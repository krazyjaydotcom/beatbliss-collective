import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FileMusic, MessageCircleQuestion, Vote } from "lucide-react";
import { AllAccessShell } from "@/components/all-access/all-access-shell";
import { useAllAccessOffer } from "@/components/all-access/offer-sheet";
import { useAllAccess } from "@/lib/all-access-provider";

const SITE = "https://mybeatcatalog.com/access";
const TITLE = "Get All Access — KRAZYJAY Membership";
const DESCRIPTION =
  "Get unlimited eligible beats, monthly private guidance from Jay, and member voting for $97/year while continuously active.";

export const Route = createFileRoute("/access/")({
  validateSearch: (search: Record<string, unknown>): { checkout?: string } => ({
    checkout: typeof search.checkout === "string" ? search.checkout : undefined,
  }),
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
    ],
    links: [{ rel: "canonical", href: SITE }],
  }),
  component: AllAccessSalesPage,
});

const benefits = [
  { icon: FileMusic, title: "Unlimited eligible beats", body: "WAV+MP3 claims and new releases." },
  {
    icon: MessageCircleQuestion,
    title: "Ask Jay monthly",
    body: "One private career question with written or voice replies.",
  },
  { icon: Vote, title: "Vote", body: "Help choose next month’s production styles." },
];

function AllAccessSalesPage() {
  const { state } = useAllAccess();
  const { checkout } = Route.useSearch();
  const { openOffer } = useAllAccessOffer();
  return (
    <AllAccessShell current="access">
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        {checkout === "complete" ? (
          <p
            role="status"
            className="mb-4 rounded-xl border border-primary/25 bg-primary/[0.06] p-4 text-sm text-primary"
          >
            Stripe checkout has returned. Your membership appears after verified payment; new buyers
            also receive a private account link.
          </p>
        ) : null}
        <section className="rounded-3xl border border-primary/25 bg-card p-6 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            KRAZYJAY ALL ACCESS
          </p>
          <h1 className="mt-3 max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Get All Access
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
            Unlimited eligible beats · Ask Jay monthly · Vote
          </p>
          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-muted-foreground line-through">$500 standard</span>
            <strong className="text-3xl font-black text-primary">$97/year locked</strong>
          </div>
          <p className="mt-2 max-w-xl text-xs leading-5 text-muted-foreground">
            Initial term and renewals are $97 while continuously active. Card billing auto-renews;
            any separate one-time Stripe payment requires manual renewal.
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {benefits.map((benefit) => (
              <div
                key={benefit.title}
                className="rounded-xl border border-border bg-background/50 p-4"
              >
                <benefit.icon className="h-5 w-5 text-primary" />
                <h2 className="mt-3 text-sm font-bold">{benefit.title}</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{benefit.body}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={openOffer}
            className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-action px-6 text-sm font-bold text-primary-foreground hover:bg-action/90"
          >
            Learn More <ArrowRight className="h-4 w-4" />
          </button>
        </section>
        {state.member.status !== "none" ? (
          <Link
            to="/members"
            className="mt-5 flex min-h-12 items-center justify-between rounded-xl border border-primary/25 bg-primary/[0.06] px-4 text-sm font-semibold text-primary"
          >
            Open My Access <ArrowRight className="h-4 w-4" />
          </Link>
        ) : null}
      </div>
    </AllAccessShell>
  );
}
