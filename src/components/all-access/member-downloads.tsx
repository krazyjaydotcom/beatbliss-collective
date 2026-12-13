import { useCallback, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Headphones, FileMusic, LibraryBig, LockKeyhole, Search } from "lucide-react";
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
import { useAllAccess } from "@/lib/all-access-provider";
import { stemUpgradeCents, tierPriceCents } from "@/lib/all-access-stem";
import { createAllAccessStemCheckout } from "@/lib/all-access-payments.functions";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { cn } from "@/lib/utils";

function isRecentRelease(beat: StoreBeat): boolean {
  const timestamp = new Date(beat.createdAt).getTime();
  return (
    Number.isFinite(timestamp) &&
    Date.now() - timestamp < 45 * 24 * 60 * 60 * 1000 &&
    Date.now() >= timestamp
  );
}

function StemCheckout({ beat, amount }: { beat: StoreBeat; amount: number }) {
  const create = useServerFn(createAllAccessStemCheckout);
  const fetchClientSecret = useCallback(async () => {
    const result = await create({
      data: {
        beatId: beat.id,
        returnUrl: `${window.location.origin}/members`,
        environment: getStripeEnvironment(),
      },
    });
    if ("error" in result) throw new Error(result.error);
    return result.clientSecret;
  }, [beat.id, create]);
  return (
    <div className="mt-4 min-h-116 overflow-hidden rounded-xl border border-border bg-background">
      <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
      <p className="p-3 text-center text-[11px] text-muted-foreground">
        Verified member price: ${(amount / 100).toFixed(2)}. Files and the Unlimited w/ STEMs
        agreement use the same secure purchase delivery as individual sales.
      </p>
    </div>
  );
}

export function MemberDownloads({ beats }: { beats: StoreBeat[] }) {
  const { state, activeBenefits, claimBeat } = useAllAccess();
  const [search, setSearch] = useState("");
  const [claiming, setClaiming] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState<{ beat: StoreBeat; amount: number } | null>(null);
  const byId = useMemo(() => new Map(beats.map((beat) => [beat.id, beat])), [beats]);
  const excluded = useMemo(() => new Set(state.excludedBeatIds), [state.excludedBeatIds]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return beats.filter(
      (beat) =>
        !excluded.has(beat.id) &&
        (!query || `${beat.title} ${beat.genre ?? ""}`.toLowerCase().includes(query)),
    );
  }, [beats, search, excluded]);

  const claim = async (beat: StoreBeat) => {
    setClaiming(beat.id);
    const result = await claimBeat(beat);
    setClaiming(null);
    if (result.ok) toast.success(result.message);
    else toast.error(result.message);
  };

  return (
    <div>
      <div>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">My Downloads</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Claim each eligible beat once with its Unlimited WAV+MP3 license. Your claimed files and
          agreements remain available after membership expiry.
        </p>
      </div>
      <section
        aria-labelledby="license-history"
        className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="license-history" className="flex items-center gap-2 text-lg font-semibold">
            <LibraryBig className="h-5 w-5 text-primary" /> License history
          </h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {state.claims.length} {state.claims.length === 1 ? "claim" : "claims"}
          </span>
        </div>
        {!activeBenefits && state.claims.length ? (
          <p className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.05] p-3 text-xs leading-5 text-muted-foreground">
            New benefits are currently{" "}
            {state.member.status === "active" ? "ineligible" : state.member.status}. Your existing
            files and license history are retained.
          </p>
        ) : null}
        {state.claims.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border px-4 py-10 text-center">
            <FileMusic className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-3 text-sm font-semibold">No member claims yet</p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
              Choose an eligible beat below. The same beat cannot be claimed twice.
            </p>
            {state.member.status === "none" ? (
              <Link
                to="/access"
                className="mt-4 inline-flex h-11 items-center rounded-lg bg-action px-4 text-xs font-bold text-primary-foreground"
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
                      <p className="mt-1 font-mono text-[10px] text-primary">
                        {item.agreementCode}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {new Date(item.claimedAt).toLocaleDateString()}
                    </span>
                    {item.downloadUrl ? (
                      <a
                        href={item.downloadUrl}
                        className="inline-flex min-h-11 items-center rounded-lg border border-primary/30 px-3 text-xs font-semibold text-primary"
                      >
                        Files &amp; agreement
                      </a>
                    ) : null}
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
              Eligible public beats and new releases. Admin exclusions stay outside the member
              library.
            </p>
          </div>
          <label className="relative block sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <span className="sr-only">Search claimable beats</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search beats"
              className="h-11 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm outline-hidden focus:border-primary"
            />
          </label>
        </div>
        {!activeBenefits ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">
            <LockKeyhole className="h-4 w-4 shrink-0 text-primary" /> An active eligible membership
            is required for new claims and STEM upgrades.
          </div>
        ) : null}
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {filtered.map((beat) => {
            const existing = state.claims.find((item) => item.beatId === beat.id);
            const requested = state.requestedBeatIds.includes(beat.id);
            const stemPrice = tierPriceCents(beat, "trackout");
            const upgradePrice = stemPrice ? stemUpgradeCents(stemPrice) : null;
            return (
              <li key={beat.id} className="flex gap-3 rounded-2xl border border-border bg-card p-3">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-24 sm:w-24">
                  <CoverArt title={beat.title} seed={beat.id} src={beat.coverUrl} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap gap-1.5">
                    {requested ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-action px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary-foreground">
                        <BadgeCheck className="h-3 w-3" /> Member-requested release
                      </span>
                    ) : null}
                    {isRecentRelease(beat) ? (
                      <span className="rounded-full border border-primary/30 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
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
                    Unlimited WAV+MP3 · one member claim
                  </p>
                  <div className="mt-auto space-y-2 pt-2">
                    <button
                      type="button"
                      disabled={Boolean(existing) || !activeBenefits || claiming === beat.id}
                      onClick={() => void claim(beat)}
                      className={cn(
                        "inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold disabled:cursor-not-allowed",
                        existing
                          ? "bg-secondary text-muted-foreground"
                          : "bg-action text-primary-foreground disabled:opacity-45",
                      )}
                    >
                      {existing ? (
                        <>
                          <BadgeCheck className="h-3.5 w-3.5" /> Claimed
                        </>
                      ) : (
                        <>
                          <Headphones className="h-3.5 w-3.5" />{" "}
                          {claiming === beat.id ? "Claiming securely…" : "Claim Unlimited license"}
                        </>
                      )}
                    </button>
                    {upgradePrice && !existing ? (
                      <button
                        type="button"
                        disabled={!activeBenefits}
                        onClick={() => setUpgrade({ beat, amount: upgradePrice })}
                        className="min-h-11 w-full rounded-lg border border-primary/30 text-[11px] font-semibold text-primary disabled:opacity-45"
                      >
                        50% STEM upgrade · ${(upgradePrice / 100).toFixed(2)}{" "}
                        <span className="text-muted-foreground line-through">
                          ${((stemPrice ?? 0) / 100).toFixed(2)}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No eligible public beats match “{search}”.
          </p>
        ) : null}
      </section>
      <Dialog
        open={Boolean(upgrade)}
        onOpenChange={(open) => {
          if (!open) setUpgrade(null);
        }}
      >
        <DialogContent className="mobile-keyboard-safe max-h-[92dvh] overflow-y-auto border-primary/25 bg-card sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>All Access STEM upgrade</DialogTitle>
            <DialogDescription>
              {upgrade?.beat.title} · 50% member upgrade. Your individual beat prices and existing
              sales remain unchanged.
            </DialogDescription>
          </DialogHeader>
          {upgrade ? <StemCheckout beat={upgrade.beat} amount={upgrade.amount} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
