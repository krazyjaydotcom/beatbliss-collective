import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Crown, FileMusic, LibraryBig, LockKeyhole, Search } from "lucide-react";
import { toast } from "sonner";
import { CoverArt } from "@/components/store/cover-art";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { StoreBeat } from "@/lib/store.functions";
import { useAllAccessDemo, type DemoClaim } from "@/lib/all-access-demo";
import { stemUpgradeCents, tierPriceCents } from "@/lib/all-access-stem";
import { cn } from "@/lib/utils";

function isRecentRelease(beat: StoreBeat): boolean {
  const timestamp = new Date(beat.createdAt).getTime();
  return (
    Number.isFinite(timestamp) &&
    Date.now() - timestamp < 45 * 24 * 60 * 60 * 1000 &&
    Date.now() >= timestamp
  );
}

export function MemberDownloads({ beats }: { beats: StoreBeat[] }) {
  const { state, activeBenefits, claimDemoBeat } = useAllAccessDemo();
  const [search, setSearch] = useState("");
  const [agreement, setAgreement] = useState<DemoClaim | null>(null);
  const byId = useMemo(() => new Map(beats.map((beat) => [beat.id, beat])), [beats]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return beats.filter(
      (beat) => !query || `${beat.title} ${beat.genre ?? ""}`.toLowerCase().includes(query),
    );
  }, [beats, search]);

  const claim = (beat: StoreBeat) => {
    const result = claimDemoBeat(beat);
    if (result.ok) toast.success(result.message);
    else toast.error(result.message);
  };

  return (
    <div>
      <div>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">My Downloads</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Claim eligible beats once and keep your demo license history after expiry. No real files
          or agreements are issued.
        </p>
      </div>

      <section
        aria-labelledby="license-history"
        className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="license-history" className="flex items-center gap-2 text-lg font-semibold">
            <LibraryBig className="h-5 w-5 text-gold" /> License history
          </h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {state.claims.length} demo {state.claims.length === 1 ? "claim" : "claims"}
          </span>
        </div>
        {!activeBenefits && state.claims.length ? (
          <p className="mt-3 rounded-xl border border-gold/20 bg-gold/[0.05] p-3 text-xs leading-5 text-muted-foreground">
            New benefits are currently{" "}
            {state.member.status === "active" ? "ineligible" : state.member.status}. Your existing
            demo history is retained.
          </p>
        ) : null}
        {state.claims.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border px-4 py-10 text-center">
            <FileMusic className="mx-auto h-8 w-8 text-gold" />
            <p className="mt-3 text-sm font-semibold">No demo claims yet</p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
              Choose an eligible beat below. The same beat cannot be claimed twice.
            </p>
            {state.member.status === "none" ? (
              <Link
                to="/access"
                className="mt-4 inline-flex h-10 items-center rounded-lg bg-gold px-4 text-xs font-bold text-gold-foreground"
              >
                Get All Access
              </Link>
            ) : null}
          </div>
        ) : (
          <ol className="mt-4 space-y-3">
            {state.claims.map((item) => {
              const beat = byId.get(item.beatId);
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-background/50 p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
                      <CoverArt
                        title={item.beatTitle}
                        seed={item.beatId}
                        src={beat?.coverUrl ?? null}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{item.beatTitle}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{item.licenseLabel}</p>
                      <p className="mt-1 font-mono text-[10px] text-gold">{item.agreementCode}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {new Date(item.claimedAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAgreement(item)}
                      className="min-h-9 rounded-lg border border-gold/30 px-3 text-xs font-semibold text-gold"
                    >
                      View demo terms
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby="claim-catalog" className="mt-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="claim-catalog" className="text-2xl font-bold tracking-tight">
              Claim from the catalog
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Eligible public beats and new releases. Exclusive Rights are excluded.
            </p>
          </div>
          <label className="relative block sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <span className="sr-only">Search claimable beats</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search beats"
              className="h-11 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm outline-none focus:border-gold"
            />
          </label>
        </div>
        {!activeBenefits ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">
            <LockKeyhole className="h-4 w-4 shrink-0 text-gold" /> Activate an eligible demo
            membership to make a new claim.
          </div>
        ) : null}
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {filtered.map((beat) => {
            const existing = state.claims.find((item) => item.beatId === beat.id);
            const requested = state.requestedBeatIds.includes(beat.id);
            const stemPrice = tierPriceCents(beat, "trackout");
            return (
              <li key={beat.id} className="flex gap-3 rounded-2xl border border-border bg-card p-3">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-24 sm:w-24">
                  <CoverArt title={beat.title} seed={beat.id} src={beat.coverUrl} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap gap-1.5">
                    {requested ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold-foreground">
                        <BadgeCheck className="h-3 w-3" /> Member-requested release
                      </span>
                    ) : null}
                    {isRecentRelease(beat) ? (
                      <span className="rounded-full border border-gold/30 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold">
                        New release
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-1.5 truncate text-sm font-semibold">{beat.title}</h3>
                  <p className="truncate text-xs text-muted-foreground">
                    {beat.genre ?? "KRAZYJAY"}
                    {beat.bpm ? ` · ${beat.bpm} BPM` : ""}
                  </p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Unlimited WAV+MP3 · one demo claim
                    {stemPrice
                      ? ` · STEM upgrade demo ${(stemUpgradeCents(stemPrice) / 100).toFixed(2)} USD (50% off)`
                      : ""}
                  </p>
                  <button
                    type="button"
                    disabled={Boolean(existing) || !activeBenefits}
                    onClick={() => claim(beat)}
                    className={cn(
                      "mt-auto inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg pt-1 text-xs font-bold disabled:cursor-not-allowed",
                      existing
                        ? "bg-secondary text-muted-foreground"
                        : "bg-gold text-gold-foreground disabled:opacity-45",
                    )}
                  >
                    {existing ? (
                      <>
                        <BadgeCheck className="h-3.5 w-3.5" /> Claimed in demo
                      </>
                    ) : (
                      <>
                        <Crown className="h-3.5 w-3.5" /> Claim demo Unlimited license
                      </>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No public beats match “{search}”.
          </p>
        ) : null}
      </section>

      <Dialog
        open={Boolean(agreement)}
        onOpenChange={(open) => {
          if (!open) setAgreement(null);
        }}
      >
        <DialogContent className="mobile-keyboard-safe max-h-[90dvh] overflow-y-auto border-gold/25 bg-card">
          <DialogHeader>
            <DialogTitle>Demo license history record</DialogTitle>
            <DialogDescription>
              Preview text only. This is not a signed agreement, proof of purchase, or file
              entitlement.
            </DialogDescription>
          </DialogHeader>
          {agreement ? (
            <div className="space-y-4 text-sm leading-6">
              <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-4">
                <p className="font-mono text-xs text-gold">{agreement.agreementCode}</p>
                <h3 className="mt-2 text-xl font-bold">{agreement.beatTitle}</h3>
                <p className="mt-1 text-muted-foreground">{agreement.licenseLabel}</p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Demo licensee</dt>
                  <dd className="mt-1 font-semibold">{state.member.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Recorded amount</dt>
                  <dd className="mt-1 font-semibold">$0.00 · membership demo</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Claimed</dt>
                  <dd className="mt-1 font-semibold">
                    {new Date(agreement.claimedAt).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Retention</dt>
                  <dd className="mt-1 font-semibold">History retained after expiry</dd>
                </div>
              </dl>
              <p className="text-muted-foreground">
                A production Unlimited claim would use the same canonical license terms and
                personalized agreement delivery as an individual Unlimited purchase. This preview
                does not generate that legal document or provide MP3/WAV downloads.
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
