/* eslint-disable @typescript-eslint/no-explicit-any -- undeployed tables are intentionally absent from generated Cloud types. */
import { createFileRoute } from "@tanstack/react-router";
import type Stripe from "stripe";
import { ALL_ACCESS_PLANS, getAccessPlan, installmentPhaseCounts } from "@/lib/all-access";
import { createStripeClient, getWebhookSecret, type StripeEnv } from "@/lib/stripe.server";

/**
 * Undeployed webhook endpoint for the sandbox-only All Access integration.
 * It is intentionally not registered with Stripe by this preview. Signature
 * verification and the All Access source marker are required before any write.
 */
function validPlan(value: string | undefined) {
  return ALL_ACCESS_PLANS.some((plan) => plan.id === value)
    ? (value as Parameters<typeof getAccessPlan>[0])
    : null;
}

function periodEnd(subscription: Stripe.Subscription): string | null {
  const item = subscription.items.data[0] as unknown as { current_period_end?: number } | undefined;
  const legacy = subscription as unknown as { current_period_end?: number };
  const timestamp = item?.current_period_end ?? legacy.current_period_end;
  return timestamp ? new Date(timestamp * 1000).toISOString() : null;
}

async function memberIdForSubscription(
  stripe: ReturnType<typeof createStripeClient>,
  subscription: Stripe.Subscription,
): Promise<string | null> {
  if (subscription.metadata.userId) return subscription.metadata.userId;
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const customer = await stripe.customers.retrieve(customerId);
  return !customer.deleted ? (customer.metadata.userId ?? null) : null;
}

async function syncMembership(
  stripe: ReturnType<typeof createStripeClient>,
  admin: any,
  subscription: Stripe.Subscription,
  environment: StripeEnv,
) {
  if (subscription.metadata.source !== "krazyjay_all_access") return;
  const userId = await memberIdForSubscription(stripe, subscription);
  const planId = validPlan(subscription.metadata.planId);
  if (!userId || !planId) throw new Error("All Access subscription is missing its member or plan");
  const plan = getAccessPlan(planId);
  const end = periodEnd(subscription);
  const endIsFuture = end ? new Date(end).getTime() > Date.now() : false;
  const status = ["active", "trialing"].includes(subscription.status)
    ? "active"
    : subscription.status === "past_due"
      ? "delinquent"
      : subscription.status === "canceled" && subscription.cancel_at_period_end && endIsFuture
        ? "active"
        : "expired";
  const { error } = await admin.from("all_access_memberships").upsert(
    {
      user_id: userId,
      plan_id: plan.id,
      status,
      stripe_customer_id:
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id,
      stripe_subscription_id: subscription.id,
      payment_environment: environment,
      current_period_end: end,
      renewal_amount_cents: plan.renewalCents,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
}

async function configureInstallmentSchedule(
  stripe: ReturnType<typeof createStripeClient>,
  subscription: Stripe.Subscription,
) {
  if (subscription.metadata.source !== "krazyjay_all_access") return;
  const planId = validPlan(subscription.metadata.planId);
  if (!planId) throw new Error("Invalid All Access plan");
  const plan = getAccessPlan(planId);
  if (plan.installments === 1 || subscription.metadata.scheduleConfigured === "true") return;
  const existingSchedule = (
    subscription as unknown as { schedule?: string | Stripe.SubscriptionSchedule | null }
  ).schedule;
  if (existingSchedule) {
    await stripe.subscriptions.update(subscription.id, {
      metadata: { ...subscription.metadata, scheduleConfigured: "true" },
    });
    return;
  }
  const monthlyPrice = subscription.items.data[0]?.price.id;
  if (!monthlyPrice) throw new Error("Installment price is missing");
  const annualPrice = await stripe.prices.create({
    currency: "usd",
    unit_amount: 15000,
    recurring: { interval: "year" },
    product_data: { name: "KRAZYJAY ALL ACCESS — $150 Annual Renewal" },
    lookup_key: `all_access_annual_150_${subscription.id}`,
  });
  const counts = installmentPhaseCounts(plan.id);
  if (!counts) throw new Error("Annual plans do not use installment schedules");
  const pausePrice = await stripe.prices.create({
    currency: "usd",
    unit_amount: 0,
    recurring: { interval: "month" },
    product_data: { name: "KRAZYJAY ALL ACCESS — First-Year No-Charge Months" },
    lookup_key: `all_access_pause_${subscription.id}`,
  });
  const schedule = await stripe.subscriptionSchedules.create({
    from_subscription: subscription.id,
  });
  // Stripe's API accepts iterations for schedule phases, while the pinned SDK's
  // current Phase type omits it. Paid months + no-charge months = exactly 12;
  // the annual $150 phase begins on the first anniversary, not early.
  const phases = [
    { items: [{ price: monthlyPrice, quantity: 1 }], iterations: counts.paidMonthlyPhases },
    { items: [{ price: pausePrice.id, quantity: 1 }], iterations: counts.noChargeMonthlyPhases },
    { items: [{ price: annualPrice.id, quantity: 1 }] },
  ];
  await stripe.subscriptionSchedules.update(schedule.id, {
    end_behavior: "release",
    phases,
    metadata: { source: "krazyjay_all_access", planId: plan.id },
  } as Stripe.SubscriptionScheduleUpdateParams);
  await stripe.subscriptions.update(subscription.id, {
    metadata: { ...subscription.metadata, scheduleConfigured: "true" },
  });
}

async function recordPaidInvoice(
  admin: any,
  stripe: ReturnType<typeof createStripeClient>,
  invoice: Stripe.Invoice,
  environment: StripeEnv,
) {
  if (invoice.status !== "paid") return;
  const subscriptionRef = (invoice as unknown as { subscription?: string | Stripe.Subscription })
    .subscription;
  if (!subscriptionRef) return;
  const subscriptionId = typeof subscriptionRef === "string" ? subscriptionRef : subscriptionRef.id;
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  if (subscription.metadata.source !== "krazyjay_all_access") return;
  const userId = await memberIdForSubscription(stripe, subscription);
  if (!userId) throw new Error("Invoice member is missing");
  const { error } = await admin.rpc("record_all_access_invoice", {
    p_user_id: userId,
    p_invoice_id: invoice.id,
    p_subscription_id: subscriptionId,
    p_amount_paid_cents: invoice.amount_paid,
    p_environment: environment,
  });
  if (error) throw error;
}

export const Route = createFileRoute("/api/public/payments/all-access-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = new URL(request.url).searchParams.get("env");
        if (env !== "sandbox")
          return Response.json({
            received: true,
            ignored: "All Access preview accepts sandbox only",
          });
        const signature = request.headers.get("stripe-signature");
        if (!signature) return new Response("Missing signature", { status: 400 });
        const body = await request.text();
        const stripe = createStripeClient(env);
        let event: Stripe.Event;
        try {
          event = await stripe.webhooks.constructEventAsync(body, signature, getWebhookSecret(env));
        } catch {
          return new Response("Invalid signature", { status: 401 });
        }
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          switch (event.type) {
            case "checkout.session.completed": {
              const session = event.data.object as Stripe.Checkout.Session;
              if (
                session.metadata?.source !== "krazyjay_all_access" ||
                session.payment_status === "unpaid"
              )
                break;
              if (!session.subscription) throw new Error("All Access checkout has no subscription");
              const subscriptionId =
                typeof session.subscription === "string"
                  ? session.subscription
                  : session.subscription.id;
              let subscription = await stripe.subscriptions.retrieve(subscriptionId);
              if (!subscription.metadata.source) {
                await stripe.subscriptions.update(subscription.id, { metadata: session.metadata });
                subscription = await stripe.subscriptions.retrieve(subscription.id);
              }
              await configureInstallmentSchedule(stripe, subscription);
              await syncMembership(stripe, supabaseAdmin, subscription, env);
              break;
            }
            case "customer.subscription.created":
            case "customer.subscription.updated":
            case "customer.subscription.deleted":
              await syncMembership(
                stripe,
                supabaseAdmin,
                event.data.object as Stripe.Subscription,
                env,
              );
              break;
            case "invoice.paid":
              await recordPaidInvoice(
                supabaseAdmin,
                stripe,
                event.data.object as Stripe.Invoice,
                env,
              );
              break;
            case "invoice.payment_failed": {
              const invoice = event.data.object as Stripe.Invoice;
              const subscriptionRef = (invoice as unknown as { subscription?: string })
                .subscription;
              if (subscriptionRef) {
                const subscription = await stripe.subscriptions.retrieve(subscriptionRef);
                if (subscription.metadata.source === "krazyjay_all_access") {
                  const userId = await memberIdForSubscription(stripe, subscription);
                  if (userId)
                    await (supabaseAdmin as any)
                      .from("all_access_memberships")
                      .update({ status: "delinquent", updated_at: new Date().toISOString() })
                      .eq("user_id", userId);
                }
              }
              break;
            }
            default:
              break;
          }
          return Response.json({ received: true });
        } catch (error) {
          console.error("All Access webhook retry required", error);
          return new Response("Retry membership fulfillment", { status: 500 });
        }
      },
    },
  },
});
