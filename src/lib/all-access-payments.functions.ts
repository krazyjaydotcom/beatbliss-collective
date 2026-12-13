/* eslint-disable @typescript-eslint/no-explicit-any -- authenticated admin context is validated before privileged access. */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { revealContactSchema, type RevealContact } from "@/lib/secret-reveal";
import { ALL_ACCESS_LOCKED_CENTS } from "@/lib/all-access";
import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";

const checkoutInput = z.object({
  billingKind: z.enum(["card_subscription", "one_time"]),
  returnUrl: z.string().url().max(2048),
  environment: z.enum(["sandbox", "live"]),
  contact: revealContactSchema.optional(),
});
type CheckoutInput = z.infer<typeof checkoutInput> & { email?: string };
type CheckoutResult = { clientSecret: string } | { error: string };

function safeAppUrl(value: string, path: "/access" | "/members"): URL {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol === "http:";
  const allowedHost = [
    "mybeatcatalog.com",
    "www.mybeatcatalog.com",
    "beatbliss-collective.lovable.app",
    "id-preview--0c1691a5-0133-4f76-a3c7-35775a2a1a9d.lovable.app",
  ].includes(url.hostname);
  if ((!local && (!allowedHost || url.protocol !== "https:")) || url.pathname !== path) {
    throw new Error("Invalid All Access return URL");
  }
  url.search = "";
  url.hash = "";
  return url;
}

function safeReturnUrl(value: string): string {
  const url = safeAppUrl(value, "/access");
  url.searchParams.set("checkout", "complete");
  url.searchParams.set("session_id", "{CHECKOUT_SESSION_ID}");
  return url.toString();
}

async function captureCheckoutContact(contact: RevealContact, email: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Reuse the private admin Access Applications inbox without its marketing/email sender.
  const { data: existing, error: lookupError } = await supabaseAdmin
    .from("access_applications")
    .select("id")
    .eq("source", "secret-all-access-checkout")
    .eq("email", email)
    .limit(1)
    .maybeSingle();
  if (lookupError) throw new Error("Your checkout details could not be saved.");
  const record = {
    name: contact.name,
    email,
    phone: contact.phone,
    source: "secret-all-access-checkout",
    answers: [],
  };
  const saved = existing
    ? await supabaseAdmin.from("access_applications").update(record).eq("id", existing.id)
    : await supabaseAdmin.from("access_applications").insert(record);
  if (saved.error) throw new Error("Your checkout details could not be saved.");
}

async function resolveOrCreateCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) throw new Error("Invalid userId");
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data[0]) return found.data[0].id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    const customer = existing.data[0];
    if (customer) {
      if (options.userId && customer.metadata.userId !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email ? { email: options.email } : {}),
    ...(options.userId ? { metadata: { userId: options.userId } } : {}),
  });
  return created.id;
}

async function activationEnabled(): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("all_access_is_enabled");
  if (error) throw new Error("All Access activation could not be verified");
  return data === true;
}

async function payLaterConfiguration(stripe: ReturnType<typeof createStripeClient>) {
  const configurations = await stripe.paymentMethodConfigurations.list({ limit: 100 });
  const configuration =
    configurations.data.find((item) => item.active && item.is_default) ??
    configurations.data.find((item) => item.active);
  return {
    cardAvailable: configuration?.card?.available === true,
    payLaterAvailable:
      configuration?.klarna?.available === true ||
      configuration?.afterpay_clearpay?.available === true,
    providers: [
      ...(configuration?.klarna?.available ? ["klarna" as const] : []),
      ...(configuration?.afterpay_clearpay?.available ? ["afterpay_clearpay" as const] : []),
    ],
  };
}

async function createCheckout(
  input: CheckoutInput,
  identity: { userId: string; email?: string } | null,
): Promise<CheckoutResult> {
  try {
    if (!(await activationEnabled()))
      return { error: "All Access checkout is not currently active." };
    const stripe = createStripeClient(input.environment);
    if (identity) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: membership } = await supabaseAdmin
        .from("all_access_memberships")
        .select("status,current_period_end,cancel_at_period_end,payment_kind")
        .eq("user_id", identity.userId)
        .maybeSingle();
      const active =
        membership?.status === "active" &&
        membership.current_period_end &&
        new Date(membership.current_period_end).getTime() > Date.now();
      if (
        active &&
        membership.payment_kind === "card_subscription" &&
        !membership.cancel_at_period_end
      ) {
        return { error: "Your annual membership is already active. Manage it from My Account." };
      }
    }
    if (!identity && input.email) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("email", input.email)
        .limit(1)
        .maybeSingle();
      if (profile?.id) {
        const { data: existing } = await supabaseAdmin
          .from("all_access_memberships")
          .select("status,current_period_end")
          .eq("user_id", profile.id)
          .maybeSingle();
        if (
          existing?.status === "active" &&
          existing.current_period_end &&
          new Date(existing.current_period_end).getTime() > Date.now()
        ) {
          return {
            error:
              "This email already has an active All Access membership. Log in before managing or renewing it.",
          };
        }
      }
    }
    const customer = await resolveOrCreateCustomer(stripe, {
      email: identity?.email ?? input.email,
      userId: identity?.userId,
    });
    // Contact capture belongs to intentional checkout only, after activation and membership checks.
    // Stripe customer fields are private; never put contact details in metadata or return URLs.
    if (input.contact) {
      await stripe.customers.update(customer, {
        name: input.contact.name,
        phone: input.contact.phone,
        // An authenticated identity owns its email; an editable form cannot rebind it.
        email: identity?.email ?? input.contact.email,
      });
    }
    const metadata: Record<string, string> = {
      source: "krazyjay_all_access",
      planId: "locked",
      billingKind: input.billingKind,
      amountCents: String(ALL_ACCESS_LOCKED_CENTS),
      environment: input.environment,
      ...(identity ? { userId: identity.userId } : {}),
    };
    const productData = {
      name: "KRAZYJAY ALL ACCESS — Locked Annual Membership",
      metadata: { source: "krazyjay_all_access", plan_id: "locked" },
    };
    const common = {
      ui_mode: "embedded_page" as const,
      customer,
      return_url: safeReturnUrl(input.returnUrl),
      metadata,
    };
    const session =
      input.billingKind === "card_subscription"
        ? await stripe.checkout.sessions.create({
            ...common,
            mode: "subscription",
            payment_method_types: ["card"],
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: "usd",
                  unit_amount: ALL_ACCESS_LOCKED_CENTS,
                  recurring: { interval: "year" },
                  product_data: productData,
                },
              },
            ],
            subscription_data: { metadata },
          })
        : await stripe.checkout.sessions.create({
            ...common,
            mode: "payment",
            // Dynamic payment methods: Stripe shows only methods available for this buyer/order.
            // No merchant installment schedule or provider approval/terms are promised here.
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: "usd",
                  unit_amount: ALL_ACCESS_LOCKED_CENTS,
                  product_data: productData,
                },
              },
            ],
            payment_intent_data: {
              description: "KRAZYJAY ALL ACCESS — one annual payment",
              metadata,
            },
          });
    if (!session.client_secret) throw new Error("Stripe did not return a client secret");
    if (input.contact)
      await captureCheckoutContact(
        input.contact,
        identity?.email ?? input.email ?? input.contact.email,
      );

    return { clientSecret: session.client_secret };
  } catch (error) {
    return { error: getStripeErrorMessage(error) };
  }
}

export const getAllAccessCheckoutOptions = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z.object({ environment: z.enum(["sandbox", "live"]) }).parse(input),
  )
  .handler(async ({ data }) => {
    if (!(await activationEnabled())) {
      return { enabled: false, cardAvailable: false, payLaterAvailable: false, providers: [] };
    }
    try {
      const stripe = createStripeClient(data.environment);
      const options = await payLaterConfiguration(stripe);
      return { enabled: true, ...options };
    } catch {
      return { enabled: true, cardAvailable: false, payLaterAvailable: false, providers: [] };
    }
  });

export const createAllAccessCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    checkoutInput
      .extend({
        email: z
          .string()
          .trim()
          .email()
          .max(254)
          .transform((value) => value.toLowerCase()),
      })
      .superRefine((value, context) => {
        if (value.contact && value.contact.email !== value.email)
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["email"],
            message: "Checkout email must match your contact email.",
          });
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<CheckoutResult> => createCheckout(data, null));

export const createMemberAllAccessCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => checkoutInput.parse(input))
  .handler(async ({ data, context }): Promise<CheckoutResult> => {
    const email = typeof context.claims.email === "string" ? context.claims.email : undefined;
    return createCheckout(data, { userId: context.userId, email });
  });

async function requireAdmin(context: { supabase: any; userId: string }) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !isAdmin) throw new Error("Forbidden");
}

async function readiness(environment: StripeEnv) {
  const checks: { id: string; label: string; ok: boolean; detail: string }[] = [];
  let enabled = false;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("all_access_settings")
      .select("enabled")
      .eq("id", true)
      .single();
    if (error) throw error;
    enabled = data.enabled;
    checks.push({
      id: "database",
      label: "Membership database",
      ok: true,
      detail: "Tables and member protections are available.",
    });
  } catch {
    checks.push({
      id: "database",
      label: "Membership database",
      ok: false,
      detail: "The isolated membership schema is unavailable.",
    });
  }
  try {
    const stripe = createStripeClient(environment);
    const configuration = await payLaterConfiguration(stripe);
    checks.push({
      id: "stripe",
      label: "Stripe connection",
      ok: true,
      detail: `${environment === "sandbox" ? "Test" : "Live"} Stripe responded successfully.`,
    });
    checks.push({
      id: "card",
      label: "Annual card billing",
      ok: configuration.cardAvailable,
      detail: configuration.cardAvailable
        ? "Card payments are available."
        : "Enable card payments in the selected Stripe environment.",
    });
    checks.push({
      id: "pay_later",
      label: "Stripe-hosted pay later",
      ok: true,
      detail: configuration.payLaterAvailable
        ? "Klarna or Afterpay is configured; Stripe still determines each buyer's eligibility."
        : "No eligible Klarna/Afterpay configuration was found. The pay-later choice stays hidden.",
    });
  } catch (error) {
    checks.push({
      id: "stripe",
      label: "Stripe connection",
      ok: false,
      detail: getStripeErrorMessage(error),
    });
  }
  return {
    enabled,
    environment,
    ready: checks.filter((check) => check.id !== "pay_later").every((check) => check.ok),
    checks,
  };
}

export const getAllAccessActivationReadiness = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ environment: z.enum(["sandbox", "live"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    return readiness(data.environment);
  });

export const setAllAccessActivation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ enabled: z.boolean(), environment: z.enum(["sandbox", "live"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    if (data.enabled && !(await readiness(data.environment)).ready) {
      throw new Error(
        "All Access cannot be activated until every required readiness check passes.",
      );
    }
    const { data: saved, error } = await context.supabase.rpc("admin_set_all_access_enabled", {
      p_enabled: data.enabled,
    });
    if (error) throw new Error("Activation could not be saved");
    return { enabled: saved === true };
  });

export const createAllAccessPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ returnUrl: z.string().url().max(2048), environment: z.enum(["sandbox", "live"]) })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<{ url: string } | { error: string }> => {
    try {
      const { data: membership } = await context.supabase
        .from("all_access_memberships")
        .select("stripe_customer_id,payment_environment")
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!membership?.stripe_customer_id || membership.payment_environment !== data.environment) {
        return { error: "No All Access billing account was found for this environment." };
      }
      const stripe = createStripeClient(data.environment);
      const url = safeAppUrl(data.returnUrl, "/members");
      const portal = await stripe.billingPortal.sessions.create({
        customer: membership.stripe_customer_id,
        return_url: url.toString(),
      });
      return { url: portal.url };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export const cancelAllAccessRenewal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ environment: z.enum(["sandbox", "live"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: membership } = await context.supabase
      .from("all_access_memberships")
      .select("stripe_subscription_id,payment_kind,payment_environment,status")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (
      !membership?.stripe_subscription_id ||
      membership.payment_kind !== "card_subscription" ||
      membership.payment_environment !== data.environment
    ) {
      throw new Error("No auto-renewing All Access membership was found.");
    }
    try {
      const stripe = createStripeClient(data.environment);
      const subscription = await stripe.subscriptions.update(membership.stripe_subscription_id, {
        cancel_at_period_end: true,
      });
      const item = subscription.items.data[0] as unknown as
        | { current_period_end?: number }
        | undefined;
      const legacy = subscription as unknown as { current_period_end?: number };
      const timestamp = item?.current_period_end ?? legacy.current_period_end;
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const membershipStatus = ["active", "trialing"].includes(subscription.status)
        ? "active"
        : subscription.status === "canceled" && timestamp && timestamp * 1000 > Date.now()
          ? "active"
          : subscription.status === "canceled" || subscription.status === "incomplete_expired"
            ? "expired"
            : "delinquent";
      const { error } = await supabaseAdmin
        .from("all_access_memberships")
        .update({
          cancel_at_period_end: true,
          status: membershipStatus,
          current_period_end: timestamp ? new Date(timestamp * 1000).toISOString() : undefined,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", context.userId);
      if (error) throw error;
      return {
        cancelled: true,
        accessThrough: timestamp ? new Date(timestamp * 1000).toISOString() : null,
      };
    } catch (error) {
      throw new Error(getStripeErrorMessage(error));
    }
  });

export const createAllAccessStemCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        beatId: z.string().uuid(),
        returnUrl: z.string().url().max(2048),
        environment: z.enum(["sandbox", "live"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<CheckoutResult> => {
    try {
      const { data: eligible, error: eligibilityError } = await context.supabase.rpc(
        "has_all_access_benefits",
        { p_user_id: context.userId },
      );
      if (eligibilityError || !eligible)
        return { error: "Active All Access benefits are required for a 50% STEM upgrade." };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: beat, error: beatError } = await supabaseAdmin
        .from("beats")
        .select("id,title,trackout_price_cents,is_active,landing_visibility")
        .eq("id", data.beatId)
        .single();
      if (beatError || !beat?.is_active || beat.landing_visibility !== "public")
        return { error: "This beat is not eligible for a member STEM upgrade." };
      const { tierPriceCents, stemUpgradeCents } = await import("@/lib/all-access-stem");
      const fullPrice = tierPriceCents(
        { priceCents: 0, trackoutPriceCents: beat.trackout_price_cents },
        "trackout",
      );
      if (!fullPrice) return { error: "A STEM price is not configured for this beat." };
      const amount = stemUpgradeCents(fullPrice);
      const stripe = createStripeClient(data.environment);
      const email = typeof context.claims.email === "string" ? context.claims.email : undefined;
      const customer = await resolveOrCreateCustomer(stripe, { email, userId: context.userId });
      const returnUrl = safeAppUrl(data.returnUrl, "/members");
      returnUrl.searchParams.set("upgrade", "complete");
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        ui_mode: "embedded_page",
        customer,
        return_url: returnUrl.toString(),
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amount,
              product_data: {
                name: `${beat.title} — Unlimited w/ STEMs (All Access 50% upgrade)`,
                metadata: { beat_id: beat.id, license_tier: "trackout" },
              },
            },
          },
        ],
        metadata: {
          source: "beat_cart",
          beat_ids: beat.id,
          tiers: "trackout",
          userId: context.userId,
          all_access_stem: "true",
          full_price_cents: String(fullPrice),
          member_discount_percent: "50",
        },
        payment_intent_data: { description: `${beat.title} — All Access STEM upgrade` },
      });
      if (!session.client_secret) throw new Error("Stripe did not return a client secret");
      return { clientSecret: session.client_secret };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export type AllAccessStripeEvent = Stripe.Event;
