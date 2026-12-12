import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  CalendarClock,
  Check,
  Crown,
  ExternalLink,
  MessageCircleQuestion,
  Send,
  Vote,
} from "lucide-react";
import { toast } from "sonner";
import { AllAccessShell } from "@/components/all-access/all-access-shell";
import {
  ALL_ACCESS_POLL_STYLES,
  easternMonthKey,
  formatAccessMoney,
  getAccessPlan,
  monthlyQuestionAvailable,
  nextMonthlyResetLabel,
  pollSchedule,
} from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";
import type { AccessMembershipStatus } from "@/lib/all-access";
import { cn } from "@/lib/utils";

const TITLE = "Members Hub — KRAZYJAY ALL ACCESS Demo";
const DESCRIPTION =
  "Preview private career questions, response alerts, monthly voting, membership status, and the KRAZYJAY ALL ACCESS member experience.";

export const Route = createFileRoute("/members")({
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

const categories = [
  "Release strategy",
  "Creative direction",
  "Marketing",
  "Career guidance",
  "Studio & production",
];

function statusCopy(status: AccessMembershipStatus): string {
  if (status === "active")
    return "New claims, one monthly question, and voting are available while eligible.";
  if (status === "delinquent")
    return "Payment delinquency suspends new benefits. Your saved library and response history remain available.";
  if (status === "expired")
    return "Membership benefits have expired. Your saved library and response history remain available.";
  return "Activate the local demo to try member claims, questions, and voting.";
}

function MembersHubPage() {
  const {
    state,
    activeBenefits,
    demoNow,
    pollPhase,
    setDemoStatus,
    cancelDemoRenewal,
    askDemoQuestion,
    submitDemoBallot,
  } = useAllAccessDemo();
  const [category, setCategory] = useState(categories[0]!);
  const [question, setQuestion] = useState("");
  const [musicLink, setMusicLink] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [suggestion, setSuggestion] = useState("");
  const now = demoNow ?? new Date(0);
  const currentPeriod = easternMonthKey(now);
  const usedPeriods = state.questions
    .filter((item) => !item.creditRestored)
    .map((item) => item.period);
  const questionAvailable = monthlyQuestionAvailable(usedPeriods, now);
  const schedule = pollSchedule(now);
  const currentBallot = state.ballots.find((ballot) => ballot.period === schedule.ballotPeriod);
  const plan = getAccessPlan(state.member.planId);
  const totals = useMemo(
    () =>
      Object.fromEntries(
        ALL_ACCESS_POLL_STYLES.map((style) => [
          style,
          state.ballots.filter(
            (ballot) => ballot.period === schedule.ballotPeriod && ballot.styles.includes(style),
          ).length,
        ]),
      ),
    [state.ballots, schedule.ballotPeriod],
  );

  if (!demoNow) {
    return (
      <AllAccessShell current="members">
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          Loading your local demo…
        </div>
      </AllAccessShell>
    );
  }

  const submitQuestion = (event: React.FormEvent) => {
    event.preventDefault();
    const result = askDemoQuestion({ category, body: question, musicLink });
    if (result.ok) {
      setQuestion("");
      setMusicLink("");
      toast.success(result.message);
    } else toast.error(result.message);
  };

  const submitBallot = (event: React.FormEvent) => {
    event.preventDefault();
    const result = submitDemoBallot(selectedStyles, suggestion);
    if (result.ok) {
      setSelectedStyles([]);
      setSuggestion("");
      toast.success(result.message);
    } else toast.error(result.message);
  };

  return (
    <AllAccessShell current="members">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Members Hub</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              Keep making your next move.
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Private guidance, member voting, and alerts—saved only in this demo browser.
            </p>
          </div>
          <Link
            to="/library"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-gold px-5 text-sm font-bold text-gold-foreground"
          >
            Open demo Library
          </Link>
        </div>

        <section
          aria-labelledby="membership-status"
          className="mt-6 rounded-2xl border border-gold/25 bg-card p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/10">
              <Crown className="h-5 w-5 text-gold" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="membership-status" className="text-lg font-semibold">
                  {state.member.name}
                </h2>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider",
                    activeBenefits
                      ? "bg-gold text-gold-foreground"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {state.member.status}
                  {state.member.status === "active" && !state.member.eligible
                    ? " · ineligible"
                    : ""}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {plan.name} · {statusCopy(state.member.status)}
              </p>
              {state.member.renewalAt ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" />{" "}
                  {state.member.autoRenew
                    ? `Demo renews ${new Date(state.member.renewalAt).toLocaleDateString()} at ${formatAccessMoney(plan.renewalCents)}`
                    : `Renewal off · demo access through ${new Date(state.member.renewalAt).toLocaleDateString()}`}
                </p>
              ) : null}
            </div>
            {state.member.status === "none" ? (
              <Link
                to="/access"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-gold px-4 text-xs font-bold text-gold-foreground"
              >
                Start demo
              </Link>
            ) : null}
          </div>
          <details className="mt-4 rounded-xl border border-border bg-background/50 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-gold">
              Preview lifecycle controls
            </summary>
            <p className="mt-2 text-xs text-muted-foreground">
              Test suspension and expiry without touching any account or billing record.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["active", "delinquent", "expired"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setDemoStatus(status)}
                  className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold capitalize hover:border-gold/50"
                >
                  Simulate {status}
                </button>
              ))}
              {state.member.status === "active" && state.member.autoRenew ? (
                <button
                  type="button"
                  onClick={cancelDemoRenewal}
                  className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:border-gold/50"
                >
                  Cancel demo renewal
                </button>
              ) : null}
            </div>
          </details>
        </section>

        {state.notifications.length ? (
          <section
            aria-labelledby="alerts-heading"
            className="mt-6 rounded-2xl border border-border bg-card p-5"
          >
            <h2 id="alerts-heading" className="flex items-center gap-2 text-sm font-semibold">
              <Bell className="h-4 w-4 text-gold" /> In-app alerts{" "}
              <span className="text-xs font-normal text-muted-foreground">demo only</span>
            </h2>
            <ul className="mt-3 space-y-2">
              {state.notifications.slice(0, 4).map((notification) => (
                <li
                  key={notification.id}
                  className="rounded-lg bg-secondary/60 px-3 py-2 text-xs leading-5 text-muted-foreground"
                >
                  {notification.body}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <section
            aria-labelledby="ask-heading"
            className="rounded-2xl border border-border bg-card p-5"
          >
            <div className="flex items-start gap-3">
              <MessageCircleQuestion className="mt-1 h-5 w-5 shrink-0 text-gold" />
              <div>
                <h2 id="ask-heading" className="text-xl font-semibold">
                  Ask KRAZYJAY
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  One private career question per calendar month. No rollover.
                </p>
              </div>
            </div>
            <div
              className={cn(
                "mt-4 rounded-xl border px-3 py-2 text-xs",
                questionAvailable
                  ? "border-gold/25 bg-gold/[0.06] text-gold"
                  : "border-border bg-secondary/50 text-muted-foreground",
              )}
            >
              {questionAvailable
                ? "This month's demo question is available."
                : "This month's question credit is used."}{" "}
              Reset: {nextMonthlyResetLabel(now)}.
            </div>
            <form onSubmit={submitQuestion} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold">
                Category
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal"
                >
                  {categories.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold">
                Your private question
                <textarea
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  maxLength={2000}
                  rows={4}
                  placeholder="What are you working through? Add context so the answer can be useful."
                  className="mt-1.5 w-full resize-none rounded-xl border border-input bg-background p-3 text-sm font-normal leading-6 outline-none focus:border-gold"
                />
                <span className="block text-right text-[10px] font-normal text-muted-foreground">
                  {question.length}/2,000
                </span>
              </label>
              <label className="block text-xs font-semibold">
                Optional music link
                <input
                  type="url"
                  value={musicLink}
                  onChange={(event) => setMusicLink(event.target.value)}
                  placeholder="https://soundcloud.com/…"
                  className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-gold"
                />
              </label>
              <button
                type="submit"
                disabled={!activeBenefits || !questionAvailable}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold text-sm font-bold text-gold-foreground disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" /> Add to private demo inbox
              </button>
            </form>

            <div className="mt-6 border-t border-border pt-5">
              <h3 className="text-sm font-semibold">Question &amp; response history</h3>
              {state.questions.length === 0 ? (
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  No demo questions yet. Your future replies will appear here, including after
                  membership expiry.
                </p>
              ) : (
                <ol className="mt-3 space-y-3">
                  {state.questions.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-border bg-background/50 p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                        <span className="text-gold">{item.category}</span>
                        <span>·</span>
                        <time>{new Date(item.createdAt).toLocaleDateString()}</time>
                        {item.creditRestored ? (
                          <span className="rounded-full bg-secondary px-2 py-0.5">
                            Credit restored
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.body}</p>
                      {item.musicLink ? (
                        <a
                          href={item.musicLink}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs text-gold underline underline-offset-4"
                        >
                          Open music link <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                      {item.replies.length ? (
                        <div className="mt-3 space-y-2 border-l-2 border-gold/40 pl-3">
                          {item.replies.map((reply) => (
                            <div key={reply.id} className="text-xs leading-5">
                              <p className="font-semibold text-gold">
                                KRAZYJAY ·{" "}
                                {reply.kind === "voice" ? "Voice reply" : "Written reply"}
                              </p>
                              {reply.body ? (
                                <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                                  {reply.body}
                                </p>
                              ) : null}
                              {reply.audioDataUrl ? (
                                <audio
                                  controls
                                  preload="none"
                                  src={reply.audioDataUrl}
                                  className="mt-2 h-9 w-full"
                                />
                              ) : null}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs italic text-muted-foreground">
                          Awaiting a demo admin reply.
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          <section
            aria-labelledby="voting-heading"
            className="rounded-2xl border border-border bg-card p-5"
          >
            <div className="flex items-start gap-3">
              <Vote className="mt-1 h-5 w-5 shrink-0 text-gold" />
              <div>
                <h2 id="voting-heading" className="text-xl font-semibold">
                  You Pick. I Produce.
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Vote for {schedule.releaseMonth} beats. Choose up to three distinct styles; one
                  ballot per member.
                </p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-gold/20 bg-gold/[0.05] p-3 text-xs leading-5 text-muted-foreground">
              <strong className="capitalize text-gold">{pollPhase}:</strong> Voting closes{" "}
              {schedule.closesLabel}; results open {schedule.resultsLabel}.
            </div>
            {currentBallot ? (
              <div className="mt-4 rounded-xl border border-border bg-secondary/50 p-3 text-sm">
                <p className="flex items-center gap-2 font-semibold text-gold">
                  <Check className="h-4 w-4" /> Demo ballot submitted
                </p>
                <p className="mt-1 text-muted-foreground">{currentBallot.styles.join(" · ")}</p>
                {currentBallot.suggestion ? (
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    “{currentBallot.suggestion}”
                  </p>
                ) : null}
              </div>
            ) : null}
            <form onSubmit={submitBallot} className="mt-4">
              <fieldset
                disabled={!activeBenefits || pollPhase !== "open" || Boolean(currentBallot)}
              >
                <legend className="text-xs font-semibold">Styles for next month</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {ALL_ACCESS_POLL_STYLES.map((style) => {
                    const checked = selectedStyles.includes(style);
                    return (
                      <label
                        key={style}
                        className={cn(
                          "flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm",
                          checked ? "border-gold/50 bg-gold/[0.07] text-gold" : "border-border",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedStyles((current) =>
                              checked
                                ? current.filter((item) => item !== style)
                                : current.length < 3
                                  ? [...current, style]
                                  : current,
                            )
                          }
                          className="h-4 w-4 accent-[var(--gold)]"
                        />
                        <span>{style}</span>
                      </label>
                    );
                  })}
                </div>
                <label className="mt-4 block text-xs font-semibold">
                  Optional production suggestion
                  <textarea
                    value={suggestion}
                    onChange={(event) => setSuggestion(event.target.value)}
                    rows={3}
                    maxLength={280}
                    placeholder="A feel, arrangement, instrumentation, or artist reference…"
                    className="mt-1.5 w-full resize-none rounded-xl border border-input bg-background p-3 text-sm font-normal outline-none focus:border-gold"
                  />
                </label>
                <button
                  type="submit"
                  className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl bg-gold text-sm font-bold text-gold-foreground disabled:opacity-45"
                >
                  Submit one demo ballot
                </button>
              </fieldset>
            </form>
            {pollPhase === "results" ? (
              <div className="mt-5 border-t border-border pt-4">
                <h3 className="text-sm font-semibold">Demo totals</h3>
                <ul className="mt-2 space-y-2">
                  {ALL_ACCESS_POLL_STYLES.map((style) => (
                    <li
                      key={style}
                      className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-xs"
                    >
                      <span>{style}</span>
                      <strong className="tabular-nums text-gold">{totals[style]} votes</strong>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  Totals reflect only ballots in this browser demo—never fabricated audience
                  results.
                </p>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </AllAccessShell>
  );
}
