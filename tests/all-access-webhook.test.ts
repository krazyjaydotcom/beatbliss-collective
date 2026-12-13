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
          price: { currency: "usd", unit_amount: amount, recurring: { interval: "year", interval_count: 1 } },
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

function fixtureStore() {
  const events = new Set<string>();
  const payments = new Map<string, any>();
  const notifications: any[] = [];
  const memberships = new Map<string, any>();
  const admin: any = {
    from(table: string) {
      let action = "select", value: any;
      const filters: Record<string, any> = {};
      const run = async () => {
        if (table === "all_access_webhook_events") {
          const key = `${value?.environment ?? filters.environment}:${value?.event_id ?? filters.event_id}`;
          if (action === "delete") { events.delete(key); return { data: null, error: null }; }
          if (events.has(key)) return { data: null, error: { code: "23505" } };
          events.add(key); return { data: { event_id: value.event_id }, error: null };
        }
        if (table === "all_access_memberships") {
          if (action === "select") return { data: memberships.get(filters.user_id) ?? null, error: null };
          const id = value.user_id ?? filters.user_id;
          memberships.set(id, { ...memberships.get(id), ...value });
          return { data: memberships.get(id), error: null };
        }
        if (table === "all_access_notifications") { notifications.push(value); return { data: value, error: null }; }
        throw new Error(`Unexpected fixture table ${table}`);
      };
      const query: any = {
        select() { return query; },
        eq(key: string, val: any) { filters[key] = val; return query; },
        insert(val: any) { action = "insert"; value = val; return query; },
        update(val: any) { action = "update"; value = val; return query; },
        upsert(val: any) { action = "upsert"; value = val; return query; },
        delete() { action = "delete"; return query; },
        maybeSingle: run,
        then(resolve: any, reject: any) { return run().then(resolve, reject); },
      };
      return query;
    },
    async rpc(name: string, args: any) {
      assert.ok(["record_all_access_invoice", "fulfill_all_access_one_time"].includes(name));
      const key = `${args.p_environment}:${args.p_invoice_id ?? args.p_session_id}`;
      if (payments.has(key)) return { data: false, error: null };
      payments.set(key, args);
      return { data: true, error: null };
    },
  };
  return { admin, events, payments, notifications, memberships };
}
const fixtureStripe: any = {
  ...stripe,
  subscriptions: { retrieve: async () => subscription() },
};
function invoiceFixture(id = "in_catalog_qa") {
  return { id, parent: { type: "subscription_details", subscription_details: { subscription: "sub_all_access_test" } }, status: "paid", amount_paid: 9700, currency: "usd", status_transitions: { paid_at: Math.floor(Date.now() / 1000) } };
}

test("Dahlia paid invoice records one $97 payment and notification across distinct event retries", async () => {
  const store = fixtureStore();
  for (const id of ["evt_qa_paid_1", "evt_qa_paid_1", "evt_qa_paid_2"]) {
    assert.equal(await handleAllAccessStripeEvent({ id, type: "invoice.paid", data: { object: invoiceFixture() } } as any, "sandbox", fixtureStripe, store.admin, "http://localhost:8080"), true);
  }
  assert.equal(store.payments.size, 1);
  assert.equal(store.notifications.length, 1);
  assert.equal(store.memberships.get("user-1").status, "active");
  assert.equal([...store.payments.values()][0].p_amount_paid_cents, 9700);
});

test("legacy invoice payload still records the verified payment", async () => {
  const store = fixtureStore();
  const invoice = { ...invoiceFixture(), parent: null, subscription: "sub_all_access_test" };
  await handleAllAccessStripeEvent({ id: "evt_legacy", type: "invoice.paid", data: { object: invoice } } as any, "sandbox", fixtureStripe, store.admin, "http://localhost:8080");
  assert.equal(store.payments.size, 1);
});

test("Dahlia payment failure pauses benefits; a paid recovery restores membership", async () => {
  const store = fixtureStore();
  await handleAllAccessStripeEvent({ id: "evt_qa_fail", type: "invoice.payment_failed", data: { object: invoiceFixture() } } as any, "sandbox", fixtureStripe, store.admin, "http://localhost:8080");
  assert.equal(store.memberships.get("user-1").status, "delinquent");
  await handleAllAccessStripeEvent({ id: "evt_qa_recovered", type: "invoice.paid", data: { object: invoiceFixture() } } as any, "sandbox", fixtureStripe, store.admin, "http://localhost:8080");
  assert.equal(store.memberships.get("user-1").status, "active");
  assert.equal(store.payments.size, 1);
});

test("unpaid completed checkout does not create membership or payment", async () => {
  const store = fixtureStore();
  await handleAllAccessStripeEvent({ id: "evt_qa_unpaid", type: "checkout.session.completed", data: { object: { metadata: { source: "krazyjay_all_access" }, payment_status: "unpaid" } } } as any, "sandbox", fixtureStripe, store.admin, "http://localhost:8080");
  assert.equal(store.memberships.size, 0);
  assert.equal(store.payments.size, 0);
});

test("one-time verified $97 payment notifies once across distinct events for the same session", async () => {
  const store = fixtureStore();
  const session = { id: "cs_catalog_qa", mode: "payment", amount_total: 9700, currency: "usd", payment_status: "paid", created: Math.floor(Date.now() / 1000), customer: "cus_qa", customer_details: { email: "catalog-qa@example.com", name: "Catalog QA", phone: "+12025550148" }, metadata: { source: "krazyjay_all_access", billingKind: "one_time", userId: "user-1" } };
  for (const id of ["evt_qa_one_1", "evt_qa_one_2"]) await handleAllAccessStripeEvent({ id, type: "checkout.session.completed", data: { object: session } } as any, "sandbox", fixtureStripe, store.admin, "http://localhost:8080");
  assert.equal(store.payments.size, 1);
  assert.equal(store.notifications.length, 1);
});

test("a different-currency invoice is not recorded as a verified $97 payment", async () => {
  const store = fixtureStore();
  await handleAllAccessStripeEvent({ id: "evt_qa_wrong_currency", type: "invoice.paid", data: { object: { ...invoiceFixture(), currency: "eur" } } } as any, "sandbox", fixtureStripe, store.admin, "http://localhost:8080");
  assert.equal(store.payments.size, 0);
  assert.equal(store.notifications.length, 0);
});
