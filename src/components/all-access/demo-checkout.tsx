import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, LockKeyhole, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatAccessMoney, getAccessPlan, type AccessPlanId } from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";

export function DemoCheckout({
  planId,
  open,
  onOpenChange,
}: {
  planId: AccessPlanId;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, completeDemoCheckout } = useAllAccessDemo();
  const plan = getAccessPlan(planId);
  const [name, setName] = useState(state.member.name);
  const [email, setEmail] = useState(state.member.email);
  const [accepted, setAccepted] = useState(false);
  const [complete, setComplete] = useState(false);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setName(state.member.name);
      setEmail(state.member.email);
      setAccepted(false);
      setComplete(false);
    }
    wasOpen.current = open;
  }, [open, planId, state.member.name, state.member.email]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email.trim()) || !accepted) {
      toast.error("Enter your name and email, then accept the demo terms.");
      return;
    }
    completeDemoCheckout({ planId, name, email });
    setComplete(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mobile-keyboard-safe max-h-[92dvh] overflow-y-auto border-gold/25 bg-card p-4 sm:max-w-lg sm:p-6">
        <DialogHeader>
          <DialogTitle className="pr-8 text-xl">
            {complete ? "Demo membership activated" : "Simulate All Access checkout"}
          </DialogTitle>
          <DialogDescription>
            Clearly labeled preview checkout. Do not enter card details; none are requested or
            transmitted.
          </DialogDescription>
        </DialogHeader>
        {complete ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold text-gold-foreground">
              <Sparkles className="h-8 w-8" />
            </div>
            <h3 className="mt-5 text-2xl font-bold tracking-tight">
              Welcome to the demo, {name.trim()}.
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Your local member view is active. Try a once-per-beat claim, Ask KRAZYJAY, and this
              month&apos;s ballot.
            </p>
            <div className="mt-5 rounded-xl border border-gold/25 bg-gold/[0.07] p-3 text-xs text-gold">
              $0 charged · no Stripe session · no real entitlement · no email sent
            </div>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Link
                to="/members"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-gold px-4 text-sm font-bold text-gold-foreground"
              >
                Open Members Hub
              </Link>
              <Link
                to="/library"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold"
              >
                Open demo Library
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gold">
                    {plan.name}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.summary}</p>
                </div>
                <p className="shrink-0 text-xl font-bold tabular-nums text-foreground">
                  {formatAccessMoney(plan.totalCents)}
                </p>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {plan.renewalTerm}
              </p>
            </div>
            <label className="block text-sm font-medium">
              Name for the demo agreement
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                maxLength={100}
                className="mt-1.5 h-12 w-full rounded-xl border border-input bg-background px-3 text-base outline-none focus:border-gold"
              />
            </label>
            <label className="block text-sm font-medium">
              Email for preview displays
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={254}
                className="mt-1.5 h-12 w-full rounded-xl border border-input bg-background px-3 text-base outline-none focus:border-gold"
              />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                Used only inside this browser demo. No message is sent.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-xs leading-relaxed text-muted-foreground">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--gold)]"
              />
              <span>
                I understand this simulates checkout only. It creates no payment, renewal,
                membership, file download, license agreement, or email.
              </span>
            </label>
            <button
              type="submit"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 text-sm font-bold text-gold-foreground hover:bg-gold/90"
            >
              <Check className="h-4 w-4" /> Simulate {formatAccessMoney(plan.totalCents)} checkout —
              no charge
            </button>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <LockKeyhole className="h-3 w-3" /> No Stripe or billing system is contacted.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
