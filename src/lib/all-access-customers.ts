/** Admin-only projection; never import fixture data or write marketing contacts here. */
export type AllAccessCustomer = {
  email: string;
  name: string | null;
  phone: string | null;
  status: string;
  membershipEnvironment: string | null;
  benefitsEligible: boolean;
  periodEnd: string | null;
  updatedAt: string;
  payments: { id: string; environment: string; amountCents: number; kind: string }[];
};
type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  display_name: string | null;
};
type Contact = {
  email: string | null;
  name: string | null;
  phone: string | null;
  created_at: string;
};
type Membership = {
  user_id: string;
  status: string;
  payment_environment: string;
  benefits_eligible: boolean;
  current_period_end: string | null;
  updated_at: string;
};
type Payment = {
  user_id: string;
  stripe_payment_id: string;
  stripe_subscription_id?: string | null;
  payment_environment: string;
  amount_paid_cents: number;
  payment_kind: string;
};
type Pending = {
  email: string;
  stripe_session_id: string;
  stripe_subscription_id?: string | null;
  payment_environment: string;
  amount_paid_cents: number;
  payment_kind: string;
  current_period_end: string | null;
  created_at: string;
  claimed_at: string | null;
};

export function mapAllAccessCustomers(input: {
  contacts: Contact[];
  profiles: Profile[];
  memberships: Membership[];
  payments: Payment[];
  pending: Pending[];
}): AllAccessCustomer[] {
  const byEmail = new Map<string, AllAccessCustomer>();
  const ensure = (email: string | null) => {
    const key = email?.trim().toLowerCase();
    if (!key) return null;
    let row = byEmail.get(key);
    if (!row) {
      row = {
        email: key,
        name: null,
        phone: null,
        status: "Checkout contact only",
        membershipEnvironment: null,
        benefitsEligible: false,
        periodEnd: null,
        updatedAt: "",
        payments: [],
      };
      byEmail.set(key, row);
    }
    return row;
  };
  // Newest contact wins; repeated attempts become one customer, not multiple prospects.
  for (const contact of [...input.contacts].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  )) {
    const row = ensure(contact.email);
    if (!row) continue;
    row.name ??= contact.name;
    row.phone ??= contact.phone;
    if (contact.created_at > row.updatedAt) row.updatedAt = contact.created_at;
  }
  for (const membership of input.memberships) {
    const profile = input.profiles.find((p) => p.id === membership.user_id);
    const row = ensure(profile?.email ?? null);
    if (!row) continue;
    row.name ??= profile?.full_name ?? profile?.display_name ?? null;
    row.status = membership.status;
    row.membershipEnvironment = membership.payment_environment;
    row.benefitsEligible = membership.benefits_eligible;
    row.periodEnd = membership.current_period_end;
    if (membership.updated_at > row.updatedAt) row.updatedAt = membership.updated_at;
  }
  const addPayment = (row: AllAccessCustomer, payment: AllAccessCustomer["payments"][number]) => {
    if (!row.payments.some((p) => p.id === payment.id && p.environment === payment.environment))
      row.payments.push(payment);
  };
  for (const payment of input.payments) {
    const row = ensure(input.profiles.find((p) => p.id === payment.user_id)?.email ?? null);
    if (row)
      addPayment(row, {
        id: payment.stripe_payment_id,
        environment: payment.payment_environment,
        amountCents: payment.amount_paid_cents,
        kind: payment.payment_kind,
      });
  }
  for (const pending of input.pending) {
    const row = ensure(pending.email);
    if (!row) continue;
    if (row.status === "Checkout contact only") {
      row.status = pending.claimed_at ? "Paid — account linked" : "Paid — account linking pending";
      row.periodEnd = pending.current_period_end;
    }
    if (pending.created_at > row.updatedAt) row.updatedAt = pending.created_at;
    const alreadyInLedger = input.payments.some(
      (p) =>
        p.payment_environment === pending.payment_environment &&
        input.profiles
          .find((profile) => profile.id === p.user_id)
          ?.email?.trim()
          .toLowerCase() === row.email &&
        (p.stripe_payment_id === pending.stripe_session_id ||
          (pending.stripe_subscription_id &&
            p.stripe_subscription_id === pending.stripe_subscription_id)),
    );
    if (!alreadyInLedger)
      addPayment(row, {
        id: pending.stripe_session_id,
        environment: pending.payment_environment,
        amountCents: pending.amount_paid_cents,
        kind: pending.payment_kind,
      });
  }
  return [...byEmail.values()];
}
