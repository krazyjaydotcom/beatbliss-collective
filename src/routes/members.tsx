import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Headphones,
  Download,
  MessageCircleQuestion,
  UserRound,
  Vote,
} from "lucide-react";
import { AllAccessShell } from "@/components/all-access/all-access-shell";
import { MemberAccount } from "@/components/all-access/member-account";
import { MemberAsk } from "@/components/all-access/member-ask";
import { MemberDownloads } from "@/components/all-access/member-downloads";
import { MemberVote } from "@/components/all-access/member-vote";
import { useAllAccessOffer } from "@/components/all-access/offer-sheet";
import { monthlyQuestionAvailable, pollSchedule } from "@/lib/all-access";
import { useAllAccess } from "@/lib/all-access-provider";
import { useAuth } from "@/hooks/use-auth";
import { listStoreBeats } from "@/lib/store.functions";

const TITLE = "My Access — KRAZYJAY ALL ACCESS";
const DESCRIPTION =
  "Open your member downloads, monthly question, member vote, and All Access billing account.";

export const Route = createFileRoute("/members")({
  loader: () => listStoreBeats(),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MembersHubPage,
});

type MemberTask = "downloads" | "ask" | "vote" | "account";

function MembersHubPage() {
  const { beats } = Route.useLoaderData();
  const { user, loading: authLoading } = useAuth();
  const { state, now, pollPhase, hydrated, error, refresh } = useAllAccess();
  const { openOffer } = useAllAccessOffer();
  const [task, setTask] = useState<MemberTask | null>(null);

  if (!authLoading && !user) {
    return (
      <AllAccessShell current="members">
        <div className="mx-auto flex min-h-full max-w-lg items-center px-4 py-10">
          <section className="w-full rounded-2xl border border-primary/25 bg-card p-6 text-center">
            <Headphones className="mx-auto h-8 w-8 text-primary" />
            <h1 className="mt-4 text-2xl font-black">Log in to My Access</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Your paid library, private questions, votes, and billing details belong to your
              account.
            </p>
            <Link
              to="/login"
              search={{ redirect: "/members" }}
              className="mt-5 inline-flex h-11 items-center rounded-xl bg-action px-5 text-sm font-bold text-primary-foreground"
            >
              Log in
            </Link>
            <Link
              to="/"
              className="mt-3 flex min-h-11 items-center justify-center rounded-xl border border-border text-sm font-semibold"
            >
              Back to beats
            </Link>
          </section>
        </div>
      </AllAccessShell>
    );
  }
  if (authLoading || !hydrated || !now)
    return (
      <AllAccessShell current="members">
        <div
          role="status"
          className="flex h-full items-center justify-center text-sm text-muted-foreground"
        >
          Loading your membership…
        </div>
      </AllAccessShell>
    );

  const questionAvailable = monthlyQuestionAvailable(
    state.questions.filter((item) => !item.creditRestored).map((item) => item.period),
    now,
  );
  const schedule = pollSchedule(now);
  const tiles = [
    {
      id: "downloads" as const,
      icon: Download,
      title: "My Downloads",
      detail: `${state.claims.length} saved ${state.claims.length === 1 ? "claim" : "claims"}`,
    },
    {
      id: "ask" as const,
      icon: MessageCircleQuestion,
      title: "Ask Jay",
      detail: questionAvailable ? "Monthly question available" : "View questions and replies",
    },
    {
      id: "vote" as const,
      icon: Vote,
      title: "Vote",
      detail: `${schedule.releaseMonth} · ${pollPhase}`,
    },
    {
      id: "account" as const,
      icon: UserRound,
      title: "My Account",
      detail: `Locked Annual · ${state.member.status}`,
    },
  ];

  return (
    <AllAccessShell current="members">
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
        {error ? (
          <section
            role="alert"
            className="mb-4 rounded-xl border border-destructive/40 bg-card p-4 text-sm text-foreground"
          >
            <h1 className="font-bold">Your membership could not be loaded</h1>
            <p className="mt-2 text-muted-foreground">
              Your library is still saved. Try loading it again.
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-3 min-h-11 rounded-xl bg-action px-4 font-semibold text-primary-foreground"
            >
              Try again
            </button>
            <Link to="/" className="ml-3 inline-flex min-h-11 items-center underline">
              Back to beats
            </Link>
          </section>
        ) : null}
        {error ? null : task ? (
          <>
            <button
              type="button"
              onClick={() => setTask(null)}
              className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> Back to My Access
            </button>
            {task === "downloads" ? <MemberDownloads beats={beats} /> : null}
            {task === "ask" ? <MemberAsk /> : null}
            {task === "vote" ? <MemberVote /> : null}
            {task === "account" ? <MemberAccount /> : null}
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                <Headphones className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-black tracking-tight sm:text-4xl">My Access</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {state.member.status === "none"
                    ? "Your membership and saved library live here."
                    : "Your beats, guidance, and account in one place."}
                </p>
              </div>
            </div>
            {state.member.status === "none" ? (
              <section className="mt-6 rounded-2xl border border-primary/25 bg-card p-5 sm:p-6">
                <h2 className="text-xl font-bold">Get All Access</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Unlimited eligible beats · Ask Jay monthly · Vote
                </p>
                <p className="mt-3 text-sm">
                  <span className="text-muted-foreground line-through">$500 standard</span>
                  <strong className="ml-2 text-primary">$97/year locked</strong>
                </p>
                <button
                  type="button"
                  onClick={openOffer}
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-action px-5 text-sm font-bold text-primary-foreground"
                >
                  Learn More <ArrowRight className="h-4 w-4" />
                </button>
              </section>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
                {tiles.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => setTask(tile.id)}
                    className="group flex min-h-36 flex-col rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/45 sm:min-h-48 sm:p-6"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <tile.icon className="h-6 w-6" />
                    </div>
                    <span className="mt-auto flex items-end justify-between gap-2 pt-4 sm:gap-3 sm:pt-6">
                      <span>
                        <span className="block text-base font-bold sm:text-xl">{tile.title}</span>
                        <span className="mt-1 block text-xs capitalize text-muted-foreground">
                          {tile.detail}
                        </span>
                      </span>
                      <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AllAccessShell>
  );
}
