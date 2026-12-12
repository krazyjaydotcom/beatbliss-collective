import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Crown, FileMusic, MessageCircleQuestion, Vote } from "lucide-react";
import { AllAccessShell, DemoBadge } from "@/components/all-access/all-access-shell";
import { DemoCheckout } from "@/components/all-access/demo-checkout";
import {
  ALL_ACCESS_PLANS,
  formatAccessMoney,
  getAccessPlan,
  type AccessPlanId,
} from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";
import { cn } from "@/lib/utils";

const SITE = "https://mybeatcatalog.com/access";
const TITLE = "KRAZYJAY ALL ACCESS — Beats, Guidance & Member Voting";
const DESCRIPTION =
  "Get the beats. Get the guidance. Help shape the sound. Explore KRAZYJAY ALL ACCESS membership options and preview the member experience.";

export const Route = createFileRoute("/access/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "robots", content: "noindex,follow" },
    ],
    links: [{ rel: "canonical", href: SITE }],
  }),
  component: AllAccessSalesPage,
});

const benefits = [
  {
    icon: FileMusic,
    title: "The catalog, with room to grow",
    body: "Claim each eligible beat once with an Unlimited WAV+MP3 license, including eligible new releases. Your claim history and personal library stay available after expiry.",
  },
  {
    icon: MessageCircleQuestion,
    title: "A private line for your next move",
    body: "Ask KRAZYJAY one career question each calendar month. Add a category and an optional music link, then follow written or voice replies in your response history.",
  },
  {
    icon: Vote,
    title: "You Pick. I Produce.",
    body: "Choose up to three styles for next month's beats and leave a suggestion. One ballot per member; voting closes on the 25th Eastern and results arrive on the 26th.",
  },
];

function AllAccessSalesPage() {
  const { state } = useAllAccessDemo();
  const [selectedPlan, setSelectedPlan] = useState<AccessPlanId>(state.member.planId ?? "locked");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const selected = getAccessPlan(selectedPlan);

  const openCheckout = (plan: AccessPlanId) => {
    setSelectedPlan(plan);
    setCheckoutOpen(true);
  };

  return (
    <AllAccessShell current="access">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <section className="relative overflow-hidden rounded-3xl border border-gold/25 bg-card px-5 py-8 sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
          <div className="relative max-w-3xl">
            <DemoBadge />
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.24em] text-gold">
              KRAZYJAY ALL ACCESS
            </p>
            <h1 className="mt-3 text-4xl font-black leading-[1.04] tracking-[-0.04em] sm:text-6xl">
              Get the beats.
              <br />
              Get the guidance.
              <br />
              <span className="text-gold">Help shape the sound.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Build your catalog, get a private answer when you need direction, and vote on what
              gets produced next—all in one artist-first membership.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => openCheckout("locked")}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-bold text-gold-foreground hover:bg-gold/90"
              >
                Try the $150/year demo <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#membership-options"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-border px-6 text-sm font-semibold hover:bg-secondary"
              >
                Compare every option
              </a>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Simulation only. No payment details, charge, or real membership.
            </p>
          </div>
        </section>

        {state.member.status !== "none" ? (
          <section className="mt-5 flex flex-col gap-3 rounded-2xl border border-gold/25 bg-gold/[0.06] p-4 sm:flex-row sm:items-center">
            <Crown className="h-5 w-5 shrink-0 text-gold" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                Your local demo status:{" "}
                <span className="capitalize text-gold">{state.member.status}</span>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {getAccessPlan(state.member.planId).name} · claims and responses stay in this
                browser.
              </p>
            </div>
            <Link
              to="/members"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-gold px-4 text-xs font-bold text-gold-foreground"
            >
              Open Members Hub
            </Link>
          </section>
        ) : null}

        <section aria-labelledby="member-benefits" className="mt-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
            More than a download bundle
          </p>
          <h2 id="member-benefits" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            A membership built around your next release.
          </h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {benefits.map((benefit) => (
              <article key={benefit.title} className="rounded-2xl border border-border bg-card p-5">
                <benefit.icon className="h-6 w-6 text-gold" />
                <h3 className="mt-4 text-lg font-semibold">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{benefit.body}</p>
              </article>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-border bg-card p-5 text-sm leading-6 text-muted-foreground">
            <strong className="text-foreground">Need more control in the mix?</strong> Members
            receive 50% off eligible Unlimited w/ STEMs upgrades. Exclusive Rights are not included
            or granted by All Access.
          </div>
        </section>

        <section
          id="membership-options"
          aria-labelledby="pricing-heading"
          className="mt-12 scroll-mt-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
                Choose your first year
              </p>
              <h2
                id="pricing-heading"
                className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
              >
                Clear totals. Clear renewals.
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">All four options below are simulations.</p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {ALL_ACCESS_PLANS.map((plan) => {
              const active = selectedPlan === plan.id;
              return (
                <article
                  key={plan.id}
                  className={cn(
                    "rounded-2xl border bg-card p-5 transition-colors",
                    active ? "border-gold/60 ring-1 ring-gold/25" : "border-border",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    aria-pressed={active}
                    className="flex w-full items-start gap-3 text-left"
                  >
                    <span
                      className={cn(
                        "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        active
                          ? "border-gold bg-gold text-gold-foreground"
                          : "border-muted-foreground",
                      )}
                    >
                      {active ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                        {plan.eyebrow}
                      </span>
                      <span className="mt-1 block text-xl font-bold">{plan.name}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-2xl font-black tabular-nums">
                        {formatAccessMoney(plan.amountCents)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        /{plan.interval === "year" ? "year" : "month"}
                      </span>
                    </span>
                  </button>
                  <p className="mt-4 text-sm font-medium text-foreground">{plan.summary}</p>
                  <div className="mt-3 flex items-center justify-between rounded-lg bg-secondary/70 px-3 py-2 text-xs">
                    <span className="text-muted-foreground">First-year total</span>
                    <span className="font-bold tabular-nums text-foreground">
                      {formatAccessMoney(plan.totalCents)}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">{plan.renewalTerm}</p>
                  <button
                    type="button"
                    onClick={() => openCheckout(plan.id)}
                    className={cn(
                      "mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold",
                      active
                        ? "bg-gold text-gold-foreground"
                        : "border border-border hover:bg-secondary",
                    )}
                  >
                    Simulate {plan.name} checkout <ArrowRight className="h-4 w-4" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-10 grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold">Cancellation, delinquency &amp; expiry</h2>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
              <li>
                Cancel renewal anytime in the demo; access remains active through the displayed paid
                term.
              </li>
              <li>
                A delinquent installment suspends new claims, questions, and votes until the demo
                status returns to active.
              </li>
              <li>
                After expiry, your personal demo library and license history remain visible, but new
                benefits stop.
              </li>
            </ul>
          </div>
          <div className="rounded-xl border border-gold/20 bg-gold/[0.05] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-gold">
              Selected: {selected.name}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{selected.summary}</p>
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-bold text-gold-foreground"
            >
              Review demo checkout · {formatAccessMoney(selected.totalCents)}
            </button>
          </div>
        </section>
      </div>
      <DemoCheckout planId={selectedPlan} open={checkoutOpen} onOpenChange={setCheckoutOpen} />
    </AllAccessShell>
  );
}
