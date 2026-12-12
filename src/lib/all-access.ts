export const ALL_ACCESS_TIME_ZONE = "America/New_York";

export type AccessPlanId = "standard" | "locked" | "installments_3" | "installments_6";
export type AccessMembershipStatus = "none" | "active" | "delinquent" | "expired";

export type AccessPlan = {
  id: AccessPlanId;
  name: string;
  eyebrow: string;
  amountCents: number;
  totalCents: number;
  installments: number;
  interval: "year" | "month";
  renewalCents: number;
  summary: string;
  renewalTerm: string;
};

export const ALL_ACCESS_PLANS: AccessPlan[] = [
  {
    id: "locked",
    name: "Locked Annual",
    eyebrow: "Best value",
    amountCents: 15000,
    totalCents: 15000,
    installments: 1,
    interval: "year",
    renewalCents: 15000,
    summary: "$150 today, then $150 annually while continuously active.",
    renewalTerm:
      "Renews at $150/year on your anniversary while continuously active. Cancel anytime; access continues through the paid term. If it lapses, the locked rate is not guaranteed.",
  },
  {
    id: "installments_3",
    name: "3-Pay",
    eyebrow: "First-year flexibility",
    amountCents: 6000,
    totalCents: 18000,
    installments: 3,
    interval: "month",
    renewalCents: 15000,
    summary: "3 monthly payments of $60. First-year total: $180.",
    renewalTerm:
      "After all 3 monthly payments, renews at $150/year on your first anniversary. Cancel anytime; no installment refund is implied. Delinquent payments suspend new benefits.",
  },
  {
    id: "installments_6",
    name: "6-Pay",
    eyebrow: "Smaller monthly payments",
    amountCents: 3500,
    totalCents: 21000,
    installments: 6,
    interval: "month",
    renewalCents: 15000,
    summary: "6 monthly payments of $35. First-year total: $210.",
    renewalTerm:
      "After all 6 monthly payments, renews at $150/year on your first anniversary. Cancel anytime; no installment refund is implied. Delinquent payments suspend new benefits.",
  },
  {
    id: "standard",
    name: "Standard Annual",
    eyebrow: "Flexible annual membership",
    amountCents: 50000,
    totalCents: 50000,
    installments: 1,
    interval: "year",
    renewalCents: 50000,
    summary: "$500 today, then $500 annually.",
    renewalTerm:
      "Renews at $500/year on your anniversary. Cancel anytime; access continues through the paid term.",
  },
];

export function getAccessPlan(id: AccessPlanId): AccessPlan {
  return ALL_ACCESS_PLANS.find((plan) => plan.id === id) ?? ALL_ACCESS_PLANS[0]!;
}

export function formatAccessMoney(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

export function stemUpgradeCents(trackoutPriceCents: number): number {
  return Math.max(0, Math.round(trackoutPriceCents * 0.5));
}

export function installmentPhaseCounts(
  planId: AccessPlanId,
): { paidMonthlyPhases: number; noChargeMonthlyPhases: number } | null {
  const plan = getAccessPlan(planId);
  if (plan.installments === 1) return null;
  return {
    paidMonthlyPhases: plan.installments,
    noChargeMonthlyPhases: 12 - plan.installments,
  };
}

export function hasAllAccessBenefits(status: AccessMembershipStatus, eligible: boolean): boolean {
  return status === "active" && eligible;
}

type EasternParts = { year: number; month: number; day: number };

function easternParts(date: Date): EasternParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ALL_ACCESS_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day") };
}

export function easternMonthKey(date: Date): string {
  const { year, month } = easternParts(date);
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function nextMonthlyResetLabel(date: Date): string {
  const { year, month } = easternParts(date);
  const next = new Date(Date.UTC(year, month, 1));
  return (
    new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(next) + " at 12:00 a.m. ET"
  );
}

export function monthlyQuestionAvailable(creditConsumingPeriods: string[], now: Date): boolean {
  return !creditConsumingPeriods.includes(easternMonthKey(now));
}

export const ALL_ACCESS_POLL_STYLES = [
  "SWAC/Marching Band",
  "Southern Soul",
  "R&B",
  "Memphis Trap",
] as const;

export type PollPhase = "open" | "closed" | "results";

export function pollSchedule(now: Date): {
  phase: PollPhase;
  ballotPeriod: string;
  releaseMonth: string;
  closesLabel: string;
  resultsLabel: string;
} {
  const { year, month, day } = easternParts(now);
  const release = new Date(Date.UTC(year, month, 1));
  const releaseMonth = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(release);
  const closes = new Date(Date.UTC(year, month - 1, 25));
  const results = new Date(Date.UTC(year, month - 1, 26));
  const formatDay = (value: Date) =>
    new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(value);
  return {
    phase: day >= 26 ? "results" : day === 25 ? "closed" : "open",
    ballotPeriod: easternMonthKey(now),
    releaseMonth,
    closesLabel: `${formatDay(closes)} at 12:00 a.m. ET`,
    resultsLabel: `${formatDay(results)} at 12:00 a.m. ET`,
  };
}

export function validateBallot(styles: string[]): string | null {
  if (styles.length < 1 || styles.length > 3) return "Choose between one and three styles.";
  if (new Set(styles).size !== styles.length) return "Each style can be selected only once.";
  if (
    styles.some(
      (style) => !ALL_ACCESS_POLL_STYLES.includes(style as (typeof ALL_ACCESS_POLL_STYLES)[number]),
    )
  ) {
    return "Choose a style from the ballot.";
  }
  return null;
}

export function anniversaryIso(startIso: string): string {
  const start = new Date(startIso);
  const month = start.getUTCMonth();
  const anniversary = new Date(start);
  anniversary.setUTCFullYear(start.getUTCFullYear() + 1);
  if (anniversary.getUTCMonth() !== month) anniversary.setUTCDate(0);
  return anniversary.toISOString();
}

export function isSafeMusicLink(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}
