import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Crown, LibraryBig } from "lucide-react";
import { toast } from "sonner";
import type { StoreBeat } from "@/lib/store.functions";
import { useAllAccess } from "@/lib/all-access-provider";
import { useAllAccessOffer } from "@/components/all-access/offer-sheet";

export function AllAccessCatalogBanner() {
  const { openOffer } = useAllAccessOffer();
  return (
    <div className="px-3 pt-3 sm:px-6">
      <div className="flex min-h-12 flex-wrap items-center gap-3 rounded-xl border border-gold/25 bg-gold/[0.06] px-3 py-2">
        <Crown className="h-4 w-4 shrink-0 text-gold" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-gold">Get All Access</p>
          <p className="text-[11px] leading-4 text-muted-foreground">
            Unlimited eligible beats · Ask Jay monthly · Vote
          </p>
        </div>
        <p className="order-last w-full shrink-0 pl-7 text-left text-[10px] text-muted-foreground md:order-none md:w-auto md:pl-0 md:text-right md:text-[11px]">
          <span className="line-through">$500 standard</span>{" "}
          <strong className="text-foreground">$97/year locked</strong>
        </p>
        <button
          type="button"
          onClick={openOffer}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-gold/30 px-2.5 text-[11px] font-bold text-gold hover:bg-gold/10"
        >
          Learn More <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AllAccessLicenseUpsell({ beat }: { beat: StoreBeat }) {
  const { state, activeBenefits, claimBeat } = useAllAccess();
  const { openOffer } = useAllAccessOffer();
  const [busy, setBusy] = useState(false);
  const claim = state.claims.find((item) => item.beatId === beat.id);
  if (state.excludedBeatIds.includes(beat.id)) return null;
  if (claim)
    return (
      <Link
        to="/library"
        className="mb-2 flex min-h-9 items-center gap-2 rounded-lg border border-gold/25 bg-gold/[0.06] px-3 py-1.5 text-[11px] text-gold"
      >
        <Check className="h-3.5 w-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">In your All Access Library</span>
        <LibraryBig className="h-3.5 w-3.5 shrink-0" />
      </Link>
    );
  if (activeBenefits)
    return (
      <div className="mb-2 flex items-center gap-2 rounded-lg border border-gold/25 bg-gold/[0.06] px-3 py-1.5">
        <Crown className="h-3.5 w-3.5 shrink-0 text-gold" />
        <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
          Unlimited WAV+MP3 claim included
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const result = await claimBeat(beat);
            setBusy(false);
            if (result.ok) toast.success(result.message);
            else toast.error(result.message);
          }}
          className="min-h-8 shrink-0 rounded-md bg-gold px-2.5 text-[11px] font-bold text-gold-foreground disabled:opacity-45"
        >
          {busy ? "Claiming…" : "Claim beat"}
        </button>
      </div>
    );
  return (
    <button
      type="button"
      onClick={openOffer}
      className="mb-2 flex min-h-9 w-full items-center gap-2 rounded-lg border border-gold/20 bg-gold/[0.045] px-3 py-1.5 text-left text-[11px] text-muted-foreground hover:bg-gold/[0.08]"
    >
      <Crown className="h-3.5 w-3.5 shrink-0 text-gold" />
      <span className="min-w-0 flex-1 truncate">Get All Access · Unlimited eligible beats</span>
      <span className="shrink-0 font-semibold text-gold">Learn More</span>
    </button>
  );
}
