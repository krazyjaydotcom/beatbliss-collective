import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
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
import { getAccessPlan, monthlyQuestionAvailable, pollSchedule } from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";
import { listStoreBeats } from "@/lib/store.functions";

const TITLE = "My Access — KRAZYJAY ALL ACCESS Demo";
const DESCRIPTION =
  "Open your demo downloads, monthly question, member vote, and membership account from one focused hub.";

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
  const { state, demoNow, pollPhase } = useAllAccessDemo();
  const { openOffer } = useAllAccessOffer();
  const [task, setTask] = useState<MemberTask | null>(null);

  if (!demoNow) {
    return (
      <AllAccessShell current="members">
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          Loading your local demo…
        </div>
      </AllAccessShell>
    );
  }

  const questionAvailable = monthlyQuestionAvailable(
    state.questions.filter((item) => !item.creditRestored).map((item) => item.period),
    demoNow,
  );
  const schedule = pollSchedule(demoNow);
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
      detail: `${getAccessPlan(state.member.planId).name} · ${state.member.status}`,
    },
  ];

  return (
    <AllAccessShell current="members">
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
        {task ? (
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
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/10">
                <Crown className="h-5 w-5 text-gold" />
              </div>
              <div>
                <h1 className="text-3xl font-black tracking-tight sm:text-4xl">My Access</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose one task to get started.
                </p>
              </div>
            </div>
            {state.member.status === "none" ? (
              <section className="mt-6 rounded-2xl border border-gold/25 bg-card p-5 sm:p-6">
                <h2 className="text-xl font-bold">Get All Access</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Unlimited eligible beats · Ask Jay monthly · Vote
                </p>
                <p className="mt-3 text-sm">
                  <span className="text-muted-foreground line-through">$500 standard</span>{" "}
                  <strong className="ml-2 text-gold">$150/year locked</strong>
                </p>
                <button
                  type="button"
                  onClick={openOffer}
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-bold text-gold-foreground"
                >
                  Learn More <ArrowRight className="h-4 w-4" />
                </button>
              </section>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {tiles.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => setTask(tile.id)}
                    className="group flex min-h-40 flex-col rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:border-gold/45 sm:min-h-48 sm:p-6"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10 text-gold">
                      <tile.icon className="h-6 w-6" />
                    </div>
                    <span className="mt-auto flex items-end justify-between gap-3 pt-6">
                      <span>
                        <span className="block text-xl font-bold">{tile.title}</span>
                        <span className="mt-1 block text-xs capitalize text-muted-foreground">
                          {tile.detail}
                        </span>
                      </span>
                      <ArrowRight className="h-5 w-5 shrink-0 text-gold transition-transform group-hover:translate-x-1" />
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
