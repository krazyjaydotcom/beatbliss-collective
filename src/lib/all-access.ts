export const ALL_ACCESS_TIME_ZONE = "America/New_York";
export const ALL_ACCESS_LOCKED_CENTS = 9700;
export const ALL_ACCESS_STANDARD_CENTS = 50000;

export type AccessPlanId = "standard" | "locked";
export type AccessBillingKind = "card_subscription" | "one_time";
export type AccessMembershipStatus = "none" | "active" | "delinquent" | "expired";

export type AccessPlan = {
  id: AccessPlanId;
  name: string;
  eyebrow: string;
  amountCents: number;
  totalCents: number;
  interval: "year";
  renewalCents: number;
  summary: string;
  renewalTerm: string;
};

export const ALL_ACCESS_PLANS: AccessPlan[] = [
  {
    id: "locked",
    name: "Locked Annual",
    eyebrow: "Best value",
    amountCents: ALL_ACCESS_LOCKED_CENTS,
    totalCents: ALL_ACCESS_LOCKED_CENTS,
    interval: "year",
    renewalCents: ALL_ACCESS_LOCKED_CENTS,
    summary: "$97 today, then $97 annually while continuously active.",
    renewalTerm:
      "Annual card membership auto-renews at $97/year while continuously active. Cancel anytime; access continues through the paid term. If it lapses, the locked rate is not guaranteed.",
  },
  {
    id: "standard",
    name: "Standard Annual",
    eyebrow: "Standard comparison",
    amountCents: ALL_ACCESS_STANDARD_CENTS,
    totalCents: ALL_ACCESS_STANDARD_CENTS,
    interval: "year",
    renewalCents: ALL_ACCESS_STANDARD_CENTS,
    summary: "Standard membership is $500/year.",
    renewalTerm:
      "The $500 standard price is comparison information, not a separate checkout offer.",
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

export function hasAllAccessBenefits(
  status: AccessMembershipStatus,
  eligible: boolean,
  currentPeriodEnd?: string | null,
  now: Date = new Date(),
): boolean {
  if (status !== "active" || !eligible) return false;
  if (currentPeriodEnd !== undefined) {
    if (!currentPeriodEnd) return false;
    const end = new Date(currentPeriodEnd).getTime();
    return Number.isFinite(end) && end > now.getTime();
  }
  return true;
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
