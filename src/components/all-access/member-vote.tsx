import { useState } from "react";
import { Check, Vote } from "lucide-react";
import { toast } from "sonner";
import { ALL_ACCESS_POLL_STYLES, pollSchedule } from "@/lib/all-access";
import { useAllAccess } from "@/lib/all-access-provider";
import { cn } from "@/lib/utils";

export function MemberVote() {
  const { state, activeBenefits, now, pollPhase, pollResults, submitBallot } = useAllAccess();
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [suggestion, setSuggestion] = useState("");
  const [busy, setBusy] = useState(false);
  const schedule = pollSchedule(now ?? new Date());
  const currentBallot = state.ballots.find((ballot) => ballot.period === schedule.ballotPeriod);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await submitBallot(selectedStyles, suggestion);
    setBusy(false);
    if (result.ok) {
      setSelectedStyles([]);
      setSuggestion("");
      toast.success(result.message);
    } else toast.error(result.message);
  };

  return (
    <section
      aria-labelledby="voting-heading"
      className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <Vote className="mt-1 h-6 w-6 shrink-0 text-primary" />
        <div>
          <h1 id="voting-heading" className="text-2xl font-black tracking-tight sm:text-3xl">
            Vote
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            You Pick. I Produce. Choose up to three styles for {schedule.releaseMonth}.
          </p>
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-primary/20 bg-primary/[0.05] p-3 text-xs leading-5 text-muted-foreground">
        <strong className="capitalize text-primary">{pollPhase}:</strong> Voting closes{" "}
        {schedule.closesLabel}; results open {schedule.resultsLabel}. One ballot per member.
      </div>
      {currentBallot ? (
        <div className="mt-4 rounded-xl border border-border bg-secondary/50 p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold text-primary">
            <Check className="h-4 w-4" /> Ballot submitted
          </p>
          <p className="mt-1 text-muted-foreground">{currentBallot.styles.join(" · ")}</p>
          {currentBallot.suggestion ? (
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              “{currentBallot.suggestion}”
            </p>
          ) : null}
        </div>
      ) : null}
      <form onSubmit={submit} className="mt-4">
        <fieldset
          disabled={busy || !activeBenefits || pollPhase !== "open" || Boolean(currentBallot)}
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
                    checked ? "border-primary/50 bg-primary/[0.07] text-primary" : "border-border",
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
                    className="h-4 w-4 accent-[var(--primary)]"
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
              className="mt-1.5 w-full resize-none rounded-xl border border-input bg-background p-3 text-sm font-normal outline-hidden focus:border-primary"
            />
          </label>
          <button
            type="submit"
            className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl bg-action text-sm font-bold text-primary-foreground disabled:opacity-45"
          >
            {busy ? "Recording ballot…" : "Submit one ballot"}
          </button>
        </fieldset>
      </form>
      {pollPhase === "results" ? (
        <div className="mt-5 border-t border-border pt-4">
          <h2 className="text-sm font-semibold">Verified member totals</h2>
          <ul className="mt-2 space-y-2">
            {ALL_ACCESS_POLL_STYLES.map((style) => (
              <li
                key={style}
                className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-xs"
              >
                <span>{style}</span>
                <strong className="tabular-nums text-primary">
                  {pollResults.find((row) => row.style === style)?.votes ?? 0} votes
                </strong>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
