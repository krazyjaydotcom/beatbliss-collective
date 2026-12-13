import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Headphones, LibraryBig } from "lucide-react";
import { toast } from "sonner";
import type { StoreBeat } from "@/lib/store.functions";
import { useAllAccess } from "@/lib/all-access-provider";

export function AllAccessLicenseUpsell({ beat }: { beat: StoreBeat }) {
  const { state, activeBenefits, claimBeat } = useAllAccess();
  const [busy, setBusy] = useState(false);
  const claim = state.claims.find((item) => item.beatId === beat.id);
  if (state.excludedBeatIds.includes(beat.id)) return null;
  if (claim)
    return (
      <Link
        to="/library"
        className="mb-2 flex min-h-11 items-center gap-2 rounded-lg border border-primary/25 bg-primary/[0.06] px-3 py-1.5 text-[11px] text-primary"
      >
        <Check className="h-3.5 w-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">In your All Access Library</span>
        <LibraryBig className="h-3.5 w-3.5 shrink-0" />
      </Link>
    );
  if (activeBenefits)
    return (
      <div className="mb-2 flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/[0.06] px-3 py-1.5">
        <Headphones className="h-3.5 w-3.5 shrink-0 text-primary" />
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
          className="min-h-11 shrink-0 rounded-md bg-action px-2.5 text-[11px] font-bold text-primary-foreground disabled:opacity-45"
        >
          {busy ? "Claiming…" : "Claim beat"}
        </button>
      </div>
    );
  return null;
}
