import assert from "node:assert/strict";
import { test } from "node:test";
import { mapAllAccessCustomers } from "../src/lib/all-access-customers.ts";
import { buildContacts } from "../src/lib/admin-customer-contacts.ts";

const contact = {
  email: "catalog-qa@example.com",
  name: "Catalog QA",
  phone: "+12025550148",
  created_at: "2026-12-13T00:00:00Z",
};
const profile = {
  id: "qa",
  email: contact.email,
  full_name: contact.name,
  display_name: contact.name,
};
const membership = {
  user_id: "qa",
  status: "active",
  payment_environment: "sandbox",
  benefits_eligible: true,
  current_period_end: "2027-12-13T00:00:00Z",
  updated_at: contact.created_at,
};
const payment = {
  user_id: "qa",
  stripe_payment_id: "in_qa",
  payment_environment: "sandbox",
  amount_paid_cents: 9700,
  payment_kind: "card_subscription",
};

test("same buyer maps private name/email/phone, membership and a $97 TEST payment without duplicate contacts or payments", () => {
  const rows = mapAllAccessCustomers({
    contacts: [contact, { ...contact, email: " Catalog-QA@EXAMPLE.COM " }],
    profiles: [profile],
    memberships: [membership],
    payments: [payment, payment],
    pending: [],
  });
  const customers = buildContacts([], [], rows);
  assert.equal(customers.length, 1);
  assert.equal(customers[0]!.name, "Catalog QA");
  assert.equal(customers[0]!.phone, "+12025550148");
  assert.equal(customers[0]!.email, "catalog-qa@example.com");
  assert.equal(customers[0]!.stage, "client");
  assert.equal(customers[0]!.allAccess!.status, "active");
  assert.equal(customers[0]!.allAccess!.membershipEnvironment, "sandbox");
  assert.equal(customers[0]!.allAccess!.payments.length, 1);
  assert.equal(customers[0]!.allAccess!.payments[0]!.amountCents, 9700);
  assert.equal(customers[0]!.allAccess!.payments[0]!.environment, "sandbox");
});
test("captured contact alone is not a paid customer or an entitlement", () => {
  const rows = mapAllAccessCustomers({
    contacts: [contact],
    profiles: [],
    memberships: [],
    payments: [],
    pending: [],
  });
  const customer = buildContacts([], [], rows)[0]!;
  assert.equal(customer.stage, "new_lead");
  assert.equal(customer.allAccess!.status, "Checkout contact only");
  assert.equal(customer.allAccess!.benefitsEligible, false);
  assert.equal(customer.allAccess!.payments.length, 0);
});
test("paid guest awaiting account linking is searchable without granting benefits; retries project one record", () => {
  const pending = {
    email: contact.email,
    stripe_session_id: "cs_qa",
    payment_environment: "sandbox",
    amount_paid_cents: 9700,
    payment_kind: "one_time",
    current_period_end: membership.current_period_end,
    created_at: contact.created_at,
    claimed_at: null,
  };
  const rows = mapAllAccessCustomers({
    contacts: [contact],
    profiles: [],
    memberships: [],
    payments: [],
    pending: [pending, pending],
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0]!.status, "Paid — account linking pending");
  assert.equal(rows[0]!.benefitsEligible, false);
  assert.equal(rows[0]!.payments.length, 1);
});
test("no cross-buyer join and payment environments stay separately labelled", () => {
  const rows = mapAllAccessCustomers({
    contacts: [contact],
    profiles: [profile],
    memberships: [membership],
    payments: [
      payment,
      { ...payment, payment_environment: "live" },
      { ...payment, user_id: "someone-else" },
    ],
    pending: [],
  });
  assert.equal(rows[0]!.payments.length, 2);
  assert.deepEqual(
    rows[0]!.payments.map((p) => p.environment),
    ["sandbox", "live"],
  );
});

test("linked guest payment remains visible even if the initial invoice preceded account linking", () => {
  const pending = {
    email: contact.email,
    stripe_session_id: "cs_qa",
    stripe_subscription_id: "sub_qa",
    payment_environment: "sandbox",
    amount_paid_cents: 9700,
    payment_kind: "card_subscription",
    current_period_end: membership.current_period_end,
    created_at: contact.created_at,
    claimed_at: contact.created_at,
  };
  const input = {
    contacts: [contact],
    profiles: [profile],
    memberships: [membership],
    payments: [],
    pending: [pending],
  };
  assert.equal(mapAllAccessCustomers(input)[0]!.payments.length, 1);
  assert.equal(
    mapAllAccessCustomers({
      ...input,
      payments: [{ ...payment, stripe_subscription_id: "sub_qa" }],
    })[0]!.payments.length,
    1,
  );
});
