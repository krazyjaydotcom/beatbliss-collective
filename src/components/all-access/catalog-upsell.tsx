import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Crown, LibraryBig } from "lucide-react";
import { toast } from "sonner";
import type { StoreBeat } from "@/lib/store.functions";
import { useAllAccessDemo } from "@/lib/all-access-demo";

export function AllAccessCatalogBanner() {
  return (
    <div className="px-3 pt-3 sm:px-6">
      <Link
        to="/access"
        className="group flex min-h-12 items-center gap-3 rounded-xl border border-gold/25 bg-gold/[0.06] px-3 py-2 text-left transition-colors hover:bg-gold/10"
      >
        <Crown className="h-4 w-4 shrink-0 text-gold" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-bold uppercase tracking-[0.1em] text-gold">
            KRAZYJAY ALL ACCESS
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">
            Unlimited WAV+MP3 claims · private guidance · member voting
          </span>
        </span>
        <span className="hidden shrink-0 text-xs font-semibold text-foreground sm:inline">
          Explore membership
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-gold transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

export function AllAccessLicenseUpsell({ beat }: { beat: StoreBeat }) {
  const { state, activeBenefits, claimDemoBeat } = useAllAccessDemo();
  const claim = state.claims.find((item) => item.beatId === beat.id);

  if (claim) {
    return (
      <Link
        to="/library"
        className="mb-2 flex min-h-9 items-center gap-2 rounded-lg border border-gold/25 bg-gold/[0.06] px-3 py-1.5 text-[11px] text-gold"
      >
        <Check className="h-3.5 w-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">In your demo All Access Library</span>
        <LibraryBig className="h-3.5 w-3.5 shrink-0" />
      </Link>
    );
  }

  if (activeBenefits) {
    return (
      <div className="mb-2 flex items-center gap-2 rounded-lg border border-gold/25 bg-gold/[0.06] px-3 py-1.5">
        <Crown className="h-3.5 w-3.5 shrink-0 text-gold" />
        <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
          Demo Unlimited WAV+MP3 claim included
        </span>
        <button
          type="button"
          onClick={() => {
            const result = claimDemoBeat(beat);
            if (result.ok) toast.success(result.message);
            else toast.error(result.message);
          }}
          className="min-h-8 shrink-0 rounded-md bg-gold px-2.5 text-[11px] font-bold text-gold-foreground"
        >
          Try demo claim
        </button>
      </div>
    );
  }

  return (
    <Link
      to="/access"
      className="mb-2 flex min-h-9 items-center gap-2 rounded-lg border border-gold/20 bg-gold/[0.045] px-3 py-1.5 text-[11px] text-muted-foreground hover:bg-gold/[0.08]"
    >
      <Crown className="h-3.5 w-3.5 shrink-0 text-gold" />
      <span className="min-w-0 flex-1 truncate">All Access: Unlimited WAV+MP3 + guidance</span>
      <span className="shrink-0 font-semibold text-gold">View demo</span>
    </Link>
  );
}
