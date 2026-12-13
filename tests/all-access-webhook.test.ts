import assert from "node:assert/strict";
import { test } from "node:test";
import { handleAllAccessStripeEvent } from "../src/lib/all-access-webhook.server.ts";

function subscription(amount = 9700): any {
  const end = Math.floor(Date.now() / 1000) + 86400 * 365;
  return {
    id: "sub_all_access_test",
    metadata: { source: "krazyjay_all_access", planId: "locked", userId: "user-1" },
    customer: "cus_test",
    status: "active",
    cancel_at_period_end: false,
    items: {
      data: [
        {
          current_period_start: end - 86400 * 365,
          current_period_end: end,
          price: { unit_amount: amount, recurring: { interval: "year", interval_count: 1 } },
        },
      ],
    },
  };
}

function mockAdmin(options: { duplicate?: boolean } = {}) {
  const upserts: any[] = [];
  let deleted = false;
  const admin = {
    from(table: string): any {
      if (table === "all_access_webhook_events")
        return {
          insert: () => ({
            select: () => ({
              maybeSingle: async () =>
                options.duplicate
                  ? { data: null, error: { code: "23505" } }
                  : { data: { event_id: "evt_test" }, error: null },
            }),
          }),
          delete: () => ({
            eq: () => ({
              eq: async () => {
                deleted = true;
                return { error: null };
              },
            }),
          }),
        };
      if (table === "all_access_memberships")
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
          }),
          upsert: async (value: any) => {
            upserts.push(value);
            return { error: null };
          },
        };
      throw new Error(`Unexpected table ${table}`);
    },
  };
  return { admin, upserts, wasDeleted: () => deleted };
}

const stripe: any = {
  customers: {
    retrieve: async () => ({ id: "cus_test", deleted: false, metadata: { userId: "user-1" } }),
  },
};

test("valid $97 annual subscription synchronizes active locked membership", async () => {
  const { admin, upserts } = mockAdmin();
  const handled = await handleAllAccessStripeEvent(
    {
      id: "evt_valid",
      type: "customer.subscription.updated",
      data: { object: subscription() },
    } as any,
    "sandbox",
    stripe,
    admin,
    "http://localhost:8080",
  );
  assert.equal(handled, true);
  assert.equal(upserts.length, 1);
  assert.equal(upserts[0].renewal_amount_cents, 9700);
  assert.equal(upserts[0].payment_kind, "card_subscription");
  assert.equal(upserts[0].status, "active");
});

test("a subscription with the old $150 price is not fulfilled", async () => {
  const { admin, upserts } = mockAdmin();
  const handled = await handleAllAccessStripeEvent(
    {
      id: "evt_old_price",
      type: "customer.subscription.updated",
      data: { object: subscription(15000) },
    } as any,
    "sandbox",
    stripe,
    admin,
    "http://localhost:8080",
  );
  assert.equal(handled, true);
  assert.equal(upserts.length, 0);
});

test("duplicate Stripe events are acknowledged without repeating membership work", async () => {
  const { admin, upserts } = mockAdmin({ duplicate: true });
  const handled = await handleAllAccessStripeEvent(
    {
      id: "evt_duplicate",
      type: "customer.subscription.updated",
      data: { object: subscription() },
    } as any,
    "sandbox",
    stripe,
    admin,
    "http://localhost:8080",
  );
  assert.equal(handled, true);
  assert.equal(upserts.length, 0);
});

test("invalid one-time amount fails and releases its webhook claim for retry", async () => {
  const { admin, wasDeleted } = mockAdmin();
  const session = {
    id: "cs_test_invalid",
    mode: "payment",
    amount_total: 15000,
    currency: "usd",
    payment_status: "paid",
    created: Math.floor(Date.now() / 1000),
    metadata: { source: "krazyjay_all_access", billingKind: "one_time" },
    customer: "cus_test",
    customer_details: { email: "buyer@example.test" },
  };
  await assert.rejects(
    () =>
      handleAllAccessStripeEvent(
        {
          id: "evt_bad_payment",
          type: "checkout.session.completed",
          data: { object: session },
        } as any,
        "sandbox",
        stripe,
        admin,
        "http://localhost:8080",
      ),
    /Invalid All Access one-time payment/,
  );
  assert.equal(wasDeleted(), true);
});

test("unrelated beat checkout is left to the existing purchase handler", async () => {
  const { admin } = mockAdmin();
  const handled = await handleAllAccessStripeEvent(
    {
      id: "evt_beat",
      type: "checkout.session.completed",
      data: { object: { metadata: { source: "beat_cart" } } },
    } as any,
    "sandbox",
    stripe,
    admin,
    "http://localhost:8080",
  );
  assert.equal(handled, false);
});
