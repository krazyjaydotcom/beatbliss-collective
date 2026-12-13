import { useMemo, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  Eye,
  Mail,
  MessageSquareReply,
  RotateCcw,
  Search,
  ShieldCheck,
  Vote,
} from "lucide-react";
import { toast } from "sonner";
import { VoiceMemoButton } from "@/components/voice-memo-button";
import { CoverArt } from "@/components/store/cover-art";
import { ALL_ACCESS_POLL_STYLES, getAccessPlan, pollSchedule } from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";
import type { StoreBeat } from "@/lib/store.functions";
import { cn } from "@/lib/utils";

export type MembershipAdminView = "members" | "questions" | "voting" | "settings";

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The recording could not be read."));
    reader.readAsDataURL(blob);
  });
}

function DemoTools({ children }: { children: ReactNode }) {
  return (
    <details className="mt-5 rounded-xl border border-border bg-background/50 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-gold">Demo tools</summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

export function MembershipAdminMembers() {
  const { state, setDemoStatus, setDemoEligible } = useAllAccessDemo();
  const plan = getAccessPlan(state.member.planId);
  return (
    <section
      aria-labelledby="membership-member"
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-gold" />
        <div>
          <h2 id="membership-member" className="text-xl font-bold">
            Members
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The isolated demo member and retained activity.
          </p>
        </div>
      </div>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-secondary/60 p-4">
          <dt className="text-xs text-muted-foreground">Member</dt>
          <dd className="mt-1 font-semibold">{state.member.name}</dd>
          <dd className="mt-1 break-all text-xs text-muted-foreground">{state.member.email}</dd>
        </div>
        <div className="rounded-xl bg-secondary/60 p-4">
          <dt className="text-xs text-muted-foreground">Plan</dt>
          <dd className="mt-1 font-semibold capitalize">
            {plan.name} · {state.member.status}
          </dd>
          <dd className="mt-1 text-xs text-muted-foreground">
            {state.member.eligible ? "Eligible" : "Ineligible"}
          </dd>
        </div>
        <div className="rounded-xl bg-secondary/60 p-4">
          <dt className="text-xs text-muted-foreground">Library</dt>
          <dd className="mt-1 text-2xl font-black text-gold">{state.claims.length}</dd>
          <dd className="text-xs text-muted-foreground">demo claims</dd>
        </div>
        <div className="rounded-xl bg-secondary/60 p-4">
          <dt className="text-xs text-muted-foreground">Participation</dt>
          <dd className="mt-1 text-2xl font-black text-gold">
            {state.questions.length + state.ballots.length}
          </dd>
          <dd className="text-xs text-muted-foreground">questions + ballots</dd>
        </div>
      </dl>
      <DemoTools>
        <p className="text-xs font-semibold text-muted-foreground">Simulate lifecycle status</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["none", "active", "delinquent", "expired"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setDemoStatus(status)}
              aria-pressed={state.member.status === status}
              className={cn(
                "min-h-10 rounded-lg border px-3 text-xs font-bold capitalize",
                state.member.status === status
                  ? "border-gold bg-gold text-gold-foreground"
                  : "border-border hover:border-gold/40",
              )}
            >
              {status}
            </button>
          ))}
        </div>
        <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border px-4 text-xs font-semibold">
          <input
            type="checkbox"
            checked={state.member.eligible}
            onChange={(event) => setDemoEligible(event.target.checked)}
            className="h-4 w-4 accent-[var(--gold)]"
          />{" "}
          Eligible for new member benefits
        </label>
        <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
          Delinquent and expired states suspend new benefits. Existing claims and responses are
          retained.
        </p>
      </DemoTools>
    </section>
  );
}

export function MembershipAdminQuestions() {
  const { state, replyToDemoQuestion, restoreDemoQuestionCredit } = useAllAccessDemo();
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const selectedQuestion =
    state.questions.find((question) => question.id === selectedQuestionId) ??
    state.questions[0] ??
    null;

  const saveWrittenReply = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedQuestion) return;
    const result = replyToDemoQuestion(selectedQuestion.id, { kind: "written", body: replyBody });
    if (result.ok) {
      setReplyBody("");
      toast.success(result.message);
    } else toast.error(result.message);
  };

  const saveVoiceReply = async (blob: Blob, durationSeconds: number) => {
    if (!selectedQuestion) throw new Error("Choose a demo question first.");
    if (durationSeconds > 90 || blob.size > 1_500_000)
      throw new Error("Keep demo voice replies under 90 seconds and 1.5 MB.");
    const audioDataUrl = await blobToDataUrl(blob);
    const result = replyToDemoQuestion(selectedQuestion.id, {
      kind: "voice",
      body: "Private voice reply",
      audioDataUrl,
      durationSeconds,
    });
    if (!result.ok) throw new Error(result.message);
    toast.success(result.message);
  };

  return (
    <div className="space-y-5">
      <section
        aria-labelledby="question-inbox"
        className="rounded-2xl border border-border bg-card p-4 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="question-inbox" className="flex items-center gap-2 text-xl font-bold">
            <MessageSquareReply className="h-5 w-5 text-gold" /> Questions
          </h2>
          <span className="text-xs text-muted-foreground">
            {state.questions.length} demo {state.questions.length === 1 ? "question" : "questions"}
          </span>
        </div>
        {state.questions.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
            No demo questions. Submit one from My Access → Ask Jay.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
            <ol className="max-h-72 space-y-2 overflow-y-auto lg:max-h-[36rem]">
              {state.questions.map((question) => (
                <li key={question.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedQuestionId(question.id)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left",
                      selectedQuestion?.id === question.id
                        ? "border-gold/50 bg-gold/[0.07]"
                        : "border-border",
                    )}
                  >
                    <span className="block text-xs font-semibold text-gold">
                      {question.category}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs leading-5 text-muted-foreground">
                      {question.body}
                    </span>
                    <span className="mt-2 block text-[10px] text-muted-foreground">
                      {question.replies.length}{" "}
                      {question.replies.length === 1 ? "reply" : "replies"}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            {selectedQuestion ? (
              <div className="min-w-0 rounded-xl border border-border bg-background/50 p-4">
                <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <span className="text-gold">{selectedQuestion.category}</span>
                  <span>·</span>
                  <time>{new Date(selectedQuestion.createdAt).toLocaleString()}</time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6">
                  {selectedQuestion.body}
                </p>
                {selectedQuestion.musicLink ? (
                  <a
                    href={selectedQuestion.musicLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex text-xs text-gold underline underline-offset-4"
                  >
                    Open submitted music link
                  </a>
                ) : null}
                <button
                  type="button"
                  disabled={selectedQuestion.creditRestored}
                  onClick={() => {
                    restoreDemoQuestionCredit(selectedQuestion.id);
                    toast.success("Demo question credit restored. Response history was kept.");
                  }}
                  className="mt-3 min-h-9 rounded-lg border border-gold/30 px-3 text-xs font-semibold text-gold disabled:opacity-45"
                >
                  {selectedQuestion.creditRestored
                    ? "Question credit restored"
                    : "Restore this month’s question credit"}
                </button>
                <div className="mt-4 border-t border-border pt-4">
                  <h3 className="text-xs font-semibold">Existing demo replies</h3>
                  {selectedQuestion.replies.length === 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">No replies yet.</p>
                  ) : (
                    <ol className="mt-2 space-y-2">
                      {selectedQuestion.replies.map((reply) => (
                        <li key={reply.id} className="rounded-lg bg-secondary/60 p-3 text-xs">
                          <p className="font-semibold text-gold">
                            {reply.kind === "voice"
                              ? `Voice reply · ${reply.durationSeconds ?? 0}s`
                              : "Written reply"}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                            {reply.body}
                          </p>
                          {reply.audioDataUrl ? (
                            <audio
                              controls
                              preload="none"
                              src={reply.audioDataUrl}
                              className="mt-2 h-9 w-full"
                            />
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
                <form onSubmit={saveWrittenReply} className="mt-4 border-t border-border pt-4">
                  <label className="block text-xs font-semibold">
                    Written reply
                    <textarea
                      value={replyBody}
                      onChange={(event) => setReplyBody(event.target.value)}
                      rows={4}
                      maxLength={4000}
                      className="mt-1.5 w-full resize-none rounded-xl border border-input bg-background p-3 text-sm font-normal leading-6 outline-none focus:border-gold"
                    />
                  </label>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-gold px-4 text-xs font-bold text-gold-foreground"
                    >
                      <MessageSquareReply className="h-3.5 w-3.5" /> Save written demo reply
                    </button>
                    <span className="text-xs text-muted-foreground">or</span>
                    <VoiceMemoButton onRecorded={saveVoiceReply} />
                  </div>
                  <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                    Voice replies use your microphone and stay in this browser. Keep them under 90
                    seconds.
                  </p>
                </form>
              </div>
            ) : null}
          </div>
        )}
      </section>
      <details className="rounded-2xl border border-border bg-card p-5">
        <summary className="cursor-pointer text-sm font-semibold text-gold">
          <Mail className="mr-2 inline h-4 w-4" /> Email preview
        </summary>
        <p className="mt-2 text-xs text-muted-foreground">
          Preview only. No email service is contacted.
        </p>
        {state.emailPreviews.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
            Reply to a demo question to create a preview.
          </p>
        ) : (
          <article className="mt-4 rounded-xl border border-gold/20 bg-background/60 p-4">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-gold">
              <Eye className="h-3 w-3" /> Latest preview · not sent
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div>
                <dt className="text-muted-foreground">To</dt>
                <dd className="mt-0.5 break-all">{state.emailPreviews[0]!.to}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Subject</dt>
                <dd className="mt-0.5 font-semibold">{state.emailPreviews[0]!.subject}</dd>
              </div>
            </dl>
            <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
              {state.emailPreviews[0]!.body}
            </p>
          </article>
        )}
      </details>
    </div>
  );
}

export function MembershipAdminVoting() {
  const { state, demoNow, setDemoPollOverride } = useAllAccessDemo();
  const schedule = pollSchedule(demoNow ?? new Date(0));
  const currentBallots = state.ballots.filter((ballot) => ballot.period === schedule.ballotPeriod);
  const totals = useMemo(
    () =>
      Object.fromEntries(
        ALL_ACCESS_POLL_STYLES.map((style) => [
          style,
          currentBallots.filter((ballot) => ballot.styles.includes(style)).length,
        ]),
      ),
    [currentBallots],
  );
  return (
    <section
      aria-labelledby="poll-controls"
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <h2 id="poll-controls" className="flex items-center gap-2 text-xl font-bold">
        <Vote className="h-5 w-5 text-gold" /> Voting
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {schedule.releaseMonth} · {currentBallots.length} demo{" "}
        {currentBallots.length === 1 ? "ballot" : "ballots"}
      </p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {ALL_ACCESS_POLL_STYLES.map((style) => (
          <li
            key={style}
            className="flex items-center justify-between rounded-xl bg-secondary/60 px-4 py-3 text-sm"
          >
            <span>{style}</span>
            <strong className="tabular-nums text-gold">{totals[style]}</strong>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        No baseline or fake votes are inserted. Automatic voting closes {schedule.closesLabel};
        results open {schedule.resultsLabel}.
      </p>
      <DemoTools>
        <label className="block text-xs font-semibold">
          Preview phase
          <select
            value={state.pollOverride}
            onChange={(event) =>
              setDemoPollOverride(event.target.value as "automatic" | "open" | "closed" | "results")
            }
            className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal"
          >
            <option value="automatic">Automatic Eastern schedule</option>
            <option value="open">Simulate voting open</option>
            <option value="closed">Simulate closed · before results</option>
            <option value="results">Simulate results published</option>
          </select>
        </label>
      </DemoTools>
    </section>
  );
}

export function MembershipAdminSettings({ beats }: { beats: StoreBeat[] }) {
  const { state, toggleRequestedBeat, resetDemo } = useAllAccessDemo();
  const [beatSearch, setBeatSearch] = useState("");
  const filteredBeats = useMemo(() => {
    const query = beatSearch.trim().toLowerCase();
    if (!query) return [];
    return beats.filter((beat) => beat.title.toLowerCase().includes(query)).slice(0, 12);
  }, [beats, beatSearch]);
  return (
    <div className="space-y-5">
      <section
        aria-labelledby="release-badges"
        className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <h2 id="release-badges" className="flex items-center gap-2 text-xl font-bold">
          <BadgeCheck className="h-5 w-5 text-gold" /> Settings
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Search for a beat to manage its demo member-requested release badge.
        </p>
        <label className="relative mt-5 block max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <span className="sr-only">Search beats for demo badge</span>
          <input
            value={beatSearch}
            onChange={(event) => setBeatSearch(event.target.value)}
            placeholder="Find a beat"
            className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm"
          />
        </label>
        {!beatSearch.trim() ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
            Beat results stay hidden until you search.
          </p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBeats.map((beat) => {
              const requested = state.requestedBeatIds.includes(beat.id);
              return (
                <li
                  key={beat.id}
                  className="flex items-center gap-3 rounded-xl border border-border p-2"
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-secondary">
                    <CoverArt title={beat.title} seed={beat.id} src={beat.coverUrl} />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                    {beat.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleRequestedBeat(beat.id)}
                    aria-pressed={requested}
                    className={cn(
                      "min-h-9 shrink-0 rounded-lg border px-2.5 text-[10px] font-bold",
                      requested
                        ? "border-gold bg-gold text-gold-foreground"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {requested ? "Badge on" : "Add badge"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {beatSearch.trim() && filteredBeats.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No beats match your search.</p>
        ) : null}
        <p className="mt-4 text-xs text-muted-foreground">
          {state.requestedBeatIds.length} demo{" "}
          {state.requestedBeatIds.length === 1 ? "badge" : "badges"} enabled. Beat records are never
          modified.
        </p>
      </section>
      <DemoTools>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Reset only this browser’s All Access demo data?")) {
              resetDemo();
              setBeatSearch("");
              toast.success("Local All Access demo reset.");
            }
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-xs font-semibold"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset local demo
        </button>
      </DemoTools>
    </div>
  );
}
