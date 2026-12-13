/* eslint-disable @typescript-eslint/no-explicit-any -- the privileged webhook client uses generated dynamic DTOs at its boundary. */
import type Stripe from "stripe";
import { randomBytes } from "crypto";
import { ALL_ACCESS_LOCKED_CENTS, anniversaryIso } from "@/lib/all-access";
import { isFulfillablePayment } from "@/lib/checkout-pricing";
import type { StripeEnv } from "@/lib/stripe.server";
import { allAccessInvoiceSubscription } from "@/lib/all-access-invoice";

function subscriptionPeriod(
  subscription: Stripe.Subscription,
  field: "start" | "end",
): string | null {
  const item = subscription.items.data[0] as unknown as
    | Record<string, number | undefined>
    | undefined;
  const legacy = subscription as unknown as Record<string, number | undefined>;
  const timestamp = item?.[`current_period_${field}`] ?? legacy[`current_period_${field}`];
  return timestamp ? new Date(timestamp * 1000).toISOString() : null;
}

function customerId(
  customer: string | Stripe.Customer | Stripe.DeletedCustomer | null,
): string | null {
  if (!customer) return null;
  return typeof customer === "string" ? customer : customer.id;
}

async function memberIdForSubscription(
  stripe: ReturnType<typeof import("@/lib/stripe.server").createStripeClient>,
  subscription: Stripe.Subscription,
): Promise<string | null> {
  if (subscription.metadata.userId) return subscription.metadata.userId;
  const id = customerId(subscription.customer);
  if (!id) return null;
  const customer = await stripe.customers.retrieve(id);
  return !customer.deleted ? customer.metadata.userId || null : null;
}

function validAnnualSubscription(subscription: Stripe.Subscription): boolean {
  if (
    subscription.metadata.source !== "krazyjay_all_access" ||
    subscription.metadata.planId !== "locked"
  )
    return false;
  const price = subscription.items.data[0]?.price;
  return (
    price?.unit_amount === ALL_ACCESS_LOCKED_CENTS &&
    price.currency === "usd" &&
    price.recurring?.interval === "year" &&
    price.recurring.interval_count === 1
  );
}

export async function syncAllAccessMembership(
  stripe: ReturnType<typeof import("@/lib/stripe.server").createStripeClient>,
  admin: any,
  subscription: Stripe.Subscription,
  environment: StripeEnv,
): Promise<boolean> {
  if (!validAnnualSubscription(subscription)) return false;
  const userId = await memberIdForSubscription(stripe, subscription);
  if (!userId) return true;
  const start = subscriptionPeriod(subscription, "start");
  const end = subscriptionPeriod(subscription, "end");
  const { data: existing } = await admin
    .from("all_access_memberships")
    .select("benefits_eligible,payment_kind,last_payment_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (
    existing?.payment_kind === "one_time" &&
    existing.last_payment_at &&
    start &&
    new Date(existing.last_payment_at).getTime() > new Date(start).getTime()
  )
    return true;
  const future = end ? new Date(end).getTime() > Date.now() : false;
  const status = ["active", "trialing"].includes(subscription.status)
    ? "active"
    : ["past_due", "incomplete", "unpaid", "paused"].includes(subscription.status)
      ? "delinquent"
      : subscription.status === "canceled" && future
        ? "active"
        : "expired";
  const { error } = await admin.from("all_access_memberships").upsert(
    {
      user_id: userId,
      plan_id: "locked",
      payment_kind: "card_subscription",
      status,
      benefits_eligible: existing?.benefits_eligible ?? true,
      stripe_customer_id: customerId(subscription.customer),
      stripe_subscription_id: subscription.id,
      payment_environment: environment,
      current_period_start: start,
      current_period_end: end,
      renewal_amount_cents: ALL_ACCESS_LOCKED_CENTS,
      cancel_at_period_end: subscription.cancel_at_period_end,
      last_payment_at: existing?.last_payment_at ?? start,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
  return true;
}

async function resolveBuyer(
  stripe: ReturnType<typeof import("@/lib/stripe.server").createStripeClient>,
  admin: any,
  metadata: Record<string, string>,
  customerReference: string | Stripe.Customer | Stripe.DeletedCustomer | null,
  email: string,
): Promise<string | null> {
  if (metadata.userId) return metadata.userId;
  const id = customerId(customerReference);
  if (id) {
    const customer = await stripe.customers.retrieve(id);
    if (!customer.deleted && customer.metadata.userId) return customer.metadata.userId;
  }
  if (!email) return null;
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .limit(1)
    .maybeSingle();
  if (profile?.id && id) {
    await stripe.customers.update(id, { metadata: { userId: profile.id } });
    return profile.id;
  }
  return null;
}

async function notify(admin: any, userId: string, body: string) {
  await admin.from("all_access_notifications").insert({ user_id: userId, body });
}

async function createPendingClaim(
  admin: any,
  input: {
    email: string;
    customer: string;
    subscription: string | null;
    session: string;
    kind: "card_subscription" | "one_time";
    environment: StripeEnv;
    start: string;
    end: string;
    origin: string;
  },
) {
  const token = randomBytes(24).toString("base64url");
  const { error } = await admin.from("all_access_pending_claims").insert({
    token,
    email: input.email.toLowerCase(),
    stripe_customer_id: input.customer,
    stripe_subscription_id: input.subscription,
    stripe_session_id: input.session,
    payment_kind: input.kind,
    payment_environment: input.environment,
    amount_paid_cents: ALL_ACCESS_LOCKED_CENTS,
    current_period_start: input.start,
    current_period_end: input.end,
  });
  if (error) throw error;
  const { queueAllAccessClaimEmail } = await import("@/lib/all-access-email.server");
  await queueAllAccessClaimEmail({
    email: input.email,
    token,
    sessionId: input.session,
    origin: input.origin,
  });
}

async function fulfillOneTime(
  stripe: ReturnType<typeof import("@/lib/stripe.server").createStripeClient>,
  admin: any,
  session: Stripe.Checkout.Session,
  environment: StripeEnv,
  origin: string,
) {
  if (
    session.mode !== "payment" ||
    session.metadata?.billingKind !== "one_time" ||
    session.amount_total !== ALL_ACCESS_LOCKED_CENTS ||
    session.currency !== "usd"
  ) {
    throw new Error("Invalid All Access one-time payment");
  }
  const email = (session.customer_details?.email || session.customer_email || "").toLowerCase();
  const customer = customerId(session.customer);
  if (!email || !customer) throw new Error("All Access payment is missing buyer details");
  const userId = await resolveBuyer(stripe, admin, session.metadata, session.customer, email);
  const paidAt = new Date(session.created * 1000).toISOString();
  const end = anniversaryIso(paidAt);
  if (userId) {
    const { data: inserted, error } = await admin.rpc("fulfill_all_access_one_time", {
      p_user_id: userId,
      p_session_id: session.id,
      p_customer_id: customer,
      p_amount_cents: session.amount_total,
      p_environment: environment,
      p_paid_at: paidAt,
      p_period_end: end,
    });
    if (error) throw error;
    if (inserted) await notify(
      admin,
      userId,
      "Your $97 All Access year is active. This one-time membership requires manual renewal.",
    );
  } else {
    const { data: existing } = await admin
      .from("all_access_pending_claims")
      .select("token")
      .eq("stripe_session_id", session.id)
      .maybeSingle();
    if (existing) {
      const { queueAllAccessClaimEmail } = await import("@/lib/all-access-email.server");
      await queueAllAccessClaimEmail({
        email,
        token: existing.token,
        sessionId: session.id,
        origin,
      });
      return;
    }
    await createPendingClaim(admin, {
      email,
      customer,
      subscription: null,
      session: session.id,
      kind: "one_time",
      environment,
      start: paidAt,
      end,
      origin,
    });
  }
}

async function fulfillSubscriptionCheckout(
  stripe: ReturnType<typeof import("@/lib/stripe.server").createStripeClient>,
  admin: any,
  session: Stripe.Checkout.Session,
  environment: StripeEnv,
  origin: string,
) {
  if (!session.subscription || session.metadata?.billingKind !== "card_subscription")
    throw new Error("Invalid All Access subscription checkout");
  const subscription = await stripe.subscriptions.retrieve(
    typeof session.subscription === "string" ? session.subscription : session.subscription.id,
  );
  if (!validAnnualSubscription(subscription))
    throw new Error("All Access subscription price validation failed");
  if (!subscription.metadata.userId && session.metadata?.userId) {
    await stripe.subscriptions.update(subscription.id, {
      metadata: { ...subscription.metadata, ...session.metadata },
    });
    subscription.metadata = { ...subscription.metadata, ...session.metadata };
  }
  const synced = await syncAllAccessMembership(stripe, admin, subscription, environment);
  if (!synced) throw new Error("All Access subscription could not be synchronized");
  const userId = await memberIdForSubscription(stripe, subscription);
  if (userId) {
    await notify(
      admin,
      userId,
      "Your $97 annual All Access membership is active. Card renewal is managed by Stripe.",
    );
    return;
  }
  const email = (session.customer_details?.email || session.customer_email || "").toLowerCase();
  const customer = customerId(session.customer);
  if (!email || !customer) throw new Error("All Access checkout is missing buyer details");
  const { data: existing } = await admin
    .from("all_access_pending_claims")
    .select("token")
    .eq("stripe_session_id", session.id)
    .maybeSingle();
  if (existing) {
    const { queueAllAccessClaimEmail } = await import("@/lib/all-access-email.server");
    await queueAllAccessClaimEmail({ email, token: existing.token, sessionId: session.id, origin });
    return;
  }
  await createPendingClaim(admin, {
    email,
    customer,
    subscription: subscription.id,
    session: session.id,
    kind: "card_subscription",
    environment,
    start:
      subscriptionPeriod(subscription, "start") ?? new Date(session.created * 1000).toISOString(),
    end:
      subscriptionPeriod(subscription, "end") ??
      anniversaryIso(new Date(session.created * 1000).toISOString()),
    origin,
  });
}

/** Returns true only for an All Access event. Failed work removes its event claim so Stripe can retry. */
export async function handleAllAccessStripeEvent(
  event: Stripe.Event,
  environment: StripeEnv,
  stripe: ReturnType<typeof import("@/lib/stripe.server").createStripeClient>,
  admin: any,
  origin: string,
): Promise<boolean> {
  let relevant = false;
  if (event.type.startsWith("checkout.session.")) {
    relevant =
      (event.data.object as Stripe.Checkout.Session).metadata?.source === "krazyjay_all_access";
  } else if (event.type.startsWith("customer.subscription.")) {
    relevant = (event.data.object as Stripe.Subscription).metadata.source === "krazyjay_all_access";
  } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
    const invoice = event.data.object as Stripe.Invoice;
    const reference = allAccessInvoiceSubscription(invoice);
    if (reference) {
      const subscription = await stripe.subscriptions.retrieve(
        reference,
      );
      relevant = subscription.metadata.source === "krazyjay_all_access";
    }
  }
  if (!relevant) return false;
  const { data: claimed, error: claimError } = await admin
    .from("all_access_webhook_events")
    .insert({ environment, event_id: event.id })
    .select("event_id")
    .maybeSingle();
  if (claimError) {
    if (claimError.code === "23505") return true;
    throw claimError;
  }
  if (!claimed) throw new Error("All Access webhook event could not be claimed");
  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      if (!isFulfillablePayment(session.payment_status)) return true;
      if (session.mode === "payment")
        await fulfillOneTime(stripe, admin, session, environment, origin);
      else await fulfillSubscriptionCheckout(stripe, admin, session, environment, origin);
    } else if (event.type.startsWith("customer.subscription.")) {
      await syncAllAccessMembership(
        stripe,
        admin,
        event.data.object as Stripe.Subscription,
        environment,
      );
    } else if (event.type === "invoice.paid") {
      const invoice = event.data.object as Stripe.Invoice;
      const reference = allAccessInvoiceSubscription(invoice);
      if (
        !reference ||
        invoice.status !== "paid" ||
        invoice.currency !== "usd" ||
        invoice.amount_paid !== ALL_ACCESS_LOCKED_CENTS
      )
        return true;
      const subscription = await stripe.subscriptions.retrieve(reference);
      if (!validAnnualSubscription(subscription)) return true;
      await syncAllAccessMembership(stripe, admin, subscription, environment);
      const userId = await memberIdForSubscription(stripe, subscription);
      if (userId) {
        const paidAt = new Date(
          invoice.status_transitions.paid_at
            ? invoice.status_transitions.paid_at * 1000
            : Date.now(),
        ).toISOString();
        const { data: inserted, error } = await admin.rpc("record_all_access_invoice", {
          p_user_id: userId,
          p_invoice_id: invoice.id,
          p_subscription_id: subscription.id,
          p_amount_paid_cents: invoice.amount_paid,
          p_environment: environment,
          p_paid_at: paidAt,
        });
        if (error) throw error;
        const { error: paymentError } = await admin
          .from("all_access_memberships")
          .update({
            last_payment_at: paidAt,
            status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId);
        if (paymentError) throw paymentError;
        if (inserted) await notify(
          admin,
          userId,
          `All Access payment received: $${(invoice.amount_paid / 100).toFixed(2)}.`,
        );
      }
    } else if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      const reference = allAccessInvoiceSubscription(invoice);
      if (reference) {
        const subscription = await stripe.subscriptions.retrieve(reference);
        const userId = await memberIdForSubscription(stripe, subscription);
        if (userId && subscription.metadata.source === "krazyjay_all_access") {
          const { error } = await admin
            .from("all_access_memberships")
            .update({ status: "delinquent", updated_at: new Date().toISOString() })
            .eq("user_id", userId);
          if (error) throw error;
          await notify(
            admin,
            userId,
            "An All Access renewal payment failed. New benefits are paused while Stripe retries; your saved library remains available.",
          );
        }
      }
    }
    return true;
  } catch (error) {
    await admin
      .from("all_access_webhook_events")
      .delete()
      .eq("environment", environment)
      .eq("event_id", event.id);
    throw error;
  }
}
