/* eslint-disable @typescript-eslint/no-explicit-any -- admin DTOs are rendered from bounded server reads. */
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, MessageSquareReply, Search, ShieldCheck, Vote } from "lucide-react";
import { toast } from "sonner";
import { VoiceMemoButton } from "@/components/voice-memo-button";
import { CoverArt } from "@/components/store/cover-art";
import {
  ALL_ACCESS_POLL_STYLES,
  easternMonthKey,
  formatAccessMoney,
  pollSchedule,
} from "@/lib/all-access";
import {
  adminGetAllAccessBallots,
  adminGetAllAccessInbox,
  adminGetAllAccessLibraryControls,
  adminGetAllAccessMembers,
  adminSetAllAccessBeatExclusion,
  adminSetAllAccessMembership,
  adminSetAllAccessPoll,
  adminSetRequestedRelease,
  replyAllAccessQuestion,
  restoreAllAccessQuestionCredit,
} from "@/lib/all-access.functions";
import {
  getAllAccessActivationReadiness,
  setAllAccessActivation,
} from "@/lib/all-access-payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import type { StoreBeat } from "@/lib/store.functions";
import { cn } from "@/lib/utils";

export type MembershipAdminView = "members" | "questions" | "voting" | "settings";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("The recording could not be read."));
    reader.readAsDataURL(blob);
  });
}

export function MembershipAdminMembers() {
  const queryClient = useQueryClient();
  const list = useServerFn(adminGetAllAccessMembers);
  const save = useServerFn(adminSetAllAccessMembership);
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { status: any; eligible: boolean }>>({});
  const query = useQuery({ queryKey: ["admin", "all-access", "members"], queryFn: () => list() });
  const members = ((query.data ?? []) as any[]).filter((member) =>
    `${member.profiles?.display_name ?? ""} ${member.profiles?.full_name ?? ""} ${member.profiles?.email ?? ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <ShieldCheck className="h-5 w-5 text-gold" /> Members
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Verified membership status and retained member activity.
          </p>
        </div>
        <span className="text-xs text-muted-foreground">{members.length} shown</span>
      </div>
      <label className="relative mt-5 block max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <span className="sr-only">Search members</span>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name or email"
          className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm"
        />
      </label>
      {query.isLoading ? (
        <p className="mt-6 text-sm text-muted-foreground">Loading members…</p>
      ) : members.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No members match this search.
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {members.map((member) => {
            const draft = drafts[member.user_id] ?? {
              status: member.status,
              eligible: member.benefits_eligible,
            };
            return (
              <li
                key={member.user_id}
                className="rounded-xl border border-border bg-background/50 p-4"
              >
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center">
                  <div>
                    <p className="font-semibold">
                      {member.profiles?.display_name || member.profiles?.full_name || "Member"}
                    </p>
                    <p className="break-all text-xs text-muted-foreground">
                      {member.profiles?.email}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {member.claimCount} claims · {member.questionCount} questions ·{" "}
                      {member.ballotCount} ballots ·{" "}
                      {member.payment_kind === "one_time" ? "manual renewal" : "card billing"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      aria-label={`Status for ${member.profiles?.email}`}
                      value={draft.status}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [member.user_id]: { ...draft, status: event.target.value },
                        }))
                      }
                      className="h-10 rounded-lg border border-input bg-background px-3 text-xs"
                    >
                      <option value="none">none</option>
                      <option value="active">active</option>
                      <option value="delinquent">delinquent</option>
                      <option value="expired">expired</option>
                    </select>
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={draft.eligible}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [member.user_id]: { ...draft, eligible: event.target.checked },
                          }))
                        }
                        className="h-4 w-4 accent-[var(--gold)]"
                      />{" "}
                      Benefits eligible
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await save({
                          data: {
                            userId: member.user_id,
                            status: draft.status,
                            benefitsEligible: draft.eligible,
                          },
                        });
                        toast.success("Membership updated");
                        await queryClient.invalidateQueries({
                          queryKey: ["admin", "all-access", "members"],
                        });
                      } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Update failed");
                      }
                    }}
                    className="min-h-10 rounded-lg bg-gold px-4 text-xs font-bold text-gold-foreground"
                  >
                    Save
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function MembershipAdminQuestions() {
  const queryClient = useQueryClient();
  const list = useServerFn(adminGetAllAccessInbox);
  const reply = useServerFn(replyAllAccessQuestion);
  const restore = useServerFn(restoreAllAccessQuestionCredit);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const query = useQuery({ queryKey: ["admin", "all-access", "questions"], queryFn: () => list() });
  const questions = (query.data ?? []) as any[];
  const selected = questions.find((question) => question.id === selectedId) ?? questions[0] ?? null;
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "all-access", "questions"] });
  const saveWritten = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    try {
      await reply({ data: { questionId: selected.id, kind: "written", body } });
      setBody("");
      toast.success("Written reply saved and member alerted");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Reply failed");
    }
  };
  const saveVoice = async (blob: Blob, durationSeconds: number) => {
    if (!selected) throw new Error("Choose a question first");
    const audioBase64 = await blobToBase64(blob);
    await reply({
      data: {
        questionId: selected.id,
        kind: "voice",
        body: "Private voice reply",
        audioBase64,
        audioMime: blob.type as any,
        durationSeconds,
      },
    });
    toast.success("Private voice reply saved and member alerted");
    await refresh();
  };
  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <MessageSquareReply className="h-5 w-5 text-gold" /> Questions
      </h2>
      {query.isLoading ? (
        <p className="mt-5 text-sm text-muted-foreground">Loading private questions…</p>
      ) : questions.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No member questions yet.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <ol className="max-h-96 space-y-2 overflow-y-auto">
            {questions.map((question) => (
              <li key={question.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(question.id)}
                  className={cn(
                    "w-full rounded-xl border p-3 text-left",
                    selected?.id === question.id
                      ? "border-gold/50 bg-gold/[0.07]"
                      : "border-border",
                  )}
                >
                  <span className="block text-xs font-semibold text-gold">{question.category}</span>
                  <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">
                    {question.body}
                  </span>
                  <span className="mt-2 block text-[10px] text-muted-foreground">
                    {question.profiles?.email} · {question.all_access_replies?.length ?? 0} replies
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {selected ? (
            <div className="rounded-xl border border-border bg-background/50 p-4">
              <p className="text-xs text-gold">
                {selected.profiles?.display_name ||
                  selected.profiles?.full_name ||
                  selected.profiles?.email}{" "}
                · {selected.period_key}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{selected.body}</p>
              {selected.music_link ? (
                <a
                  href={selected.music_link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex text-xs text-gold underline"
                >
                  Open submitted music
                </a>
              ) : null}
              <button
                type="button"
                disabled={!selected.credit_used}
                onClick={async () => {
                  await restore({ data: { questionId: selected.id } });
                  toast.success("Monthly question credit restored");
                  await refresh();
                }}
                className="mt-3 min-h-9 rounded-lg border border-gold/30 px-3 text-xs text-gold disabled:opacity-45"
              >
                {selected.credit_used ? "Restore this month’s credit" : "Credit restored"}
              </button>
              <div className="mt-4 border-t border-border pt-4">
                <h3 className="text-xs font-semibold">Response history</h3>
                {selected.all_access_replies?.length ? (
                  <ul className="mt-2 space-y-2">
                    {selected.all_access_replies.map((item: any) => (
                      <li key={item.id} className="rounded-lg bg-secondary/60 p-3 text-xs">
                        <strong className="text-gold">{item.kind}</strong>
                        <p className="mt-1 text-muted-foreground">{item.body}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">No replies yet.</p>
                )}
              </div>
              <form onSubmit={saveWritten} className="mt-4 border-t border-border pt-4">
                <label className="text-xs font-semibold">
                  Written reply
                  <textarea
                    required
                    maxLength={4000}
                    rows={4}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-input bg-background p-3 text-sm font-normal"
                  />
                </label>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="h-10 rounded-lg bg-gold px-4 text-xs font-bold text-gold-foreground"
                  >
                    Save written reply
                  </button>
                  <VoiceMemoButton onRecorded={saveVoice} />
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Replies are private to this member and admins. Voice audio is stored in the
                  private bucket and served through short-lived signed URLs.
                </p>
              </form>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}

export function MembershipAdminVoting() {
  const list = useServerFn(adminGetAllAccessBallots);
  const save = useServerFn(adminSetAllAccessPoll);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "all-access", "voting"], queryFn: () => list() });
  const schedule = pollSchedule(new Date());
  const ballots = ((query.data?.ballots ?? []) as any[]).filter(
    (ballot) => ballot.period_key === schedule.ballotPeriod,
  );
  const totals = useMemo(
    () =>
      Object.fromEntries(
        ALL_ACCESS_POLL_STYLES.map((style) => [
          style,
          ballots.filter((ballot) => ballot.styles.includes(style)).length,
        ]),
      ),
    [ballots],
  );
  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Vote className="h-5 w-5 text-gold" /> Voting
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {schedule.releaseMonth} · {ballots.length} verified{" "}
        {ballots.length === 1 ? "ballot" : "ballots"}
      </p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {ALL_ACCESS_POLL_STYLES.map((style) => (
          <li
            key={style}
            className="flex items-center justify-between rounded-xl bg-secondary/60 px-4 py-3 text-sm"
          >
            <span>{style}</span>
            <strong className="text-gold">{totals[style]}</strong>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Automatic voting closes {schedule.closesLabel}; results open {schedule.resultsLabel}.
      </p>
      <label className="mt-5 block max-w-sm text-xs font-semibold">
        Poll override
        <select
          value={query.data?.phase ?? "automatic"}
          onChange={async (event) => {
            await save({
              data: { period: easternMonthKey(new Date()), phase: event.target.value as any },
            });
            toast.success("Poll phase updated");
            await queryClient.invalidateQueries({ queryKey: ["admin", "all-access", "voting"] });
          }}
          className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
        >
          <option value="automatic">Automatic Eastern schedule</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="results">Results published</option>
        </select>
      </label>
    </section>
  );
}

export function MembershipAdminSettings({ beats }: { beats: StoreBeat[] }) {
  const environment = getStripeEnvironment();
  const queryClient = useQueryClient();
  const readinessFn = useServerFn(getAllAccessActivationReadiness);
  const setActivation = useServerFn(setAllAccessActivation);
  const controlsFn = useServerFn(adminGetAllAccessLibraryControls);
  const releaseFn = useServerFn(adminSetRequestedRelease);
  const exclusionFn = useServerFn(adminSetAllAccessBeatExclusion);
  const readiness = useQuery({
    queryKey: ["admin", "all-access", "readiness", environment],
    queryFn: () => readinessFn({ data: { environment } }),
  });
  const controls = useQuery({
    queryKey: ["admin", "all-access", "controls"],
    queryFn: () => controlsFn(),
  });
  const [search, setSearch] = useState("");
  const filtered = search.trim()
    ? beats
        .filter((beat) => beat.title.toLowerCase().includes(search.trim().toLowerCase()))
        .slice(0, 12)
    : [];
  const requested = new Set((controls.data?.requested ?? []).map((item: any) => item.beat_id));
  const excluded = new Set((controls.data?.excluded ?? []).map((item: any) => item.beat_id));
  const refreshControls = () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "all-access", "controls"] });
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-gold/25 bg-card p-5 sm:p-6">
        <h2 className="text-xl font-bold">New-membership activation</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Master switch for new All Access checkout. Existing paid member benefits and downloads are
          not switched off.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-bold",
              readiness.data?.enabled
                ? "bg-gold text-gold-foreground"
                : "bg-secondary text-muted-foreground",
            )}
          >
            {readiness.data?.enabled ? "ON" : "OFF"}
          </span>
          <button
            type="button"
            disabled={readiness.isLoading || (!readiness.data?.enabled && !readiness.data?.ready)}
            onClick={async () => {
              if (!readiness.data) return;
              if (
                !readiness.data.enabled &&
                !window.confirm(
                  "Activate new All Access checkout in the selected Stripe environment?",
                )
              )
                return;
              try {
                await setActivation({ data: { enabled: !readiness.data.enabled, environment } });
                toast.success("Activation setting saved");
                await queryClient.invalidateQueries({
                  queryKey: ["admin", "all-access", "readiness", environment],
                });
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Activation failed");
              }
            }}
            className="min-h-10 rounded-lg border border-gold/30 px-4 text-xs font-bold text-gold disabled:opacity-45"
          >
            {readiness.data?.enabled ? "Turn new checkout off" : "Activate when ready"}
          </button>
        </div>
        <ul className="mt-4 space-y-2">
          {readiness.data?.checks.map((check) => (
            <li key={check.id} className="rounded-lg bg-secondary/50 p-3 text-xs">
              <strong className={check.ok ? "text-gold" : "text-destructive"}>
                {check.ok ? "Ready" : "Needs attention"} · {check.label}
              </strong>
              <p className="mt-1 text-muted-foreground">{check.detail}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Selected environment: {environment === "sandbox" ? "Stripe test" : "Stripe live"}.
          Activation never bypasses these server-side checks.
        </p>
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <BadgeCheck className="h-5 w-5 text-gold" /> Library controls
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Search to manage member-requested badges or exclude a beat from new member claims.
          Existing claims and individual sales are unchanged.
        </p>
        <label className="relative mt-5 block max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <span className="sr-only">Search beats</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a beat"
            className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm"
          />
        </label>
        {!search.trim() ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
            Beat results stay hidden until you search.
          </p>
        ) : (
          <ul className="mt-4 grid gap-2 lg:grid-cols-2">
            {filtered.map((beat) => (
              <li
                key={beat.id}
                className="flex items-center gap-3 rounded-xl border border-border p-3"
              >
                <div className="h-10 w-10 overflow-hidden rounded-lg">
                  <CoverArt title={beat.title} seed={beat.id} src={beat.coverUrl} />
                </div>
                <span className="min-w-0 flex-1 truncate text-xs font-semibold">{beat.title}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await releaseFn({
                      data: {
                        beatId: beat.id,
                        period: easternMonthKey(new Date()),
                        enabled: !requested.has(beat.id),
                      },
                    });
                    await refreshControls();
                  }}
                  className="min-h-9 rounded-lg border border-border px-2 text-[10px] font-bold"
                >
                  {requested.has(beat.id) ? "Badge on" : "Add badge"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await exclusionFn({
                      data: {
                        beatId: beat.id,
                        excluded: !excluded.has(beat.id),
                        reason: excluded.has(beat.id) ? "" : "Excluded by admin",
                      },
                    });
                    await refreshControls();
                  }}
                  className="min-h-9 rounded-lg border border-border px-2 text-[10px] font-bold"
                >
                  {excluded.has(beat.id) ? "Eligible" : "Exclude"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
        Locked annual price: <strong className="text-gold">{formatAccessMoney(9700)}</strong>.
        Individual Unlimited w/ STEMs prices remain unchanged; eligible members receive a
        server-calculated 50% upgrade.
      </section>
    </div>
  );
}
