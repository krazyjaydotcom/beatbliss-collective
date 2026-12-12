import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ALL_ACCESS_PLANS, getAccessPlan } from "@/lib/all-access";
import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";

/**
 * Undeployed Stripe sandbox integration for the future live member UI.
 * The /access demo never imports or calls this function. Sandbox is mandatory:
 * no browser argument can route this integration to live billing.
 */
async function resolveOrCreateCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error("Invalid userId");
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data.length) return found.data[0].id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    if (existing.data.length) {
      const customer = existing.data[0];
      if (options.userId && customer.metadata?.userId !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

function safeReturnUrl(value: string): string {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol === "http:";
  const production =
    ["mybeatcatalog.com", "www.mybeatcatalog.com"].includes(url.hostname) &&
    url.protocol === "https:";
  if ((!local && !production) || url.pathname !== "/access")
    throw new Error("Invalid All Access return URL");
  return url.toString();
}

export const createAllAccessSandboxCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        planId: z.enum(
          ALL_ACCESS_PLANS.map((plan) => plan.id) as [
            "standard",
            "locked",
            "installments_3",
            "installments_6",
          ],
        ),
        returnUrl: z
          .string()
          .url()
          .max(2048)
          .refine((value) => {
            try {
              safeReturnUrl(value);
              return true;
            } catch {
              return false;
            }
          }),
        environment: z.literal("sandbox"),
      })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<{ clientSecret: string } | { error: string }> => {
    try {
      const environment: StripeEnv = data.environment;
      const stripe = createStripeClient(environment);
      const plan = getAccessPlan(data.planId);
      const email = typeof context.claims.email === "string" ? context.claims.email : undefined;
      const customer = await resolveOrCreateCustomer(stripe, { email, userId: context.userId });
      const metadata = {
        source: "krazyjay_all_access",
        userId: context.userId,
        planId: plan.id,
        installments: String(plan.installments),
        renewalAmountCents: String(plan.renewalCents),
        environment,
      };
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        ui_mode: "embedded_page",
        customer,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: plan.amountCents,
              recurring: { interval: plan.interval },
              product_data: {
                name: `KRAZYJAY ALL ACCESS — ${plan.name}`,
                metadata: { plan_id: plan.id, source: "krazyjay_all_access" },
              },
            },
          },
        ],
        return_url: safeReturnUrl(data.returnUrl),
        metadata,
        subscription_data: { metadata },
      });
      if (!session.client_secret) throw new Error("Stripe did not return a client secret");
      return { clientSecret: session.client_secret };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });
