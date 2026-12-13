import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Crown, FileMusic, MessageCircleQuestion, Vote } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatAccessMoney, getAccessPlan, type AccessPlanId } from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";
import { cn } from "@/lib/utils";

type OfferStep = "offer" | "confirm" | "complete";
type AllAccessOfferValue = { openOffer: () => void };

const AllAccessOfferContext = createContext<AllAccessOfferValue | null>(null);

const benefits = [
  { icon: FileMusic, text: "Unlimited eligible beats with WAV+MP3 licenses." },
  { icon: MessageCircleQuestion, text: "Ask Jay one private career question monthly." },
  { icon: Vote, text: "Vote on the styles Jay produces next." },
];

export function useAllAccessOffer() {
  const context = useContext(AllAccessOfferContext);
  if (!context) throw new Error("useAllAccessOffer must be used within AllAccessOfferProvider");
  return context;
}

export function AllAccessOfferProvider({ children }: { children: ReactNode }) {
  const { state, completeDemoCheckout } = useAllAccessDemo();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<OfferStep>("offer");
  const [planId, setPlanId] = useState<AccessPlanId>("locked");
  const [name, setName] = useState(state.member.name);
  const [email, setEmail] = useState(state.member.email);
  const [accepted, setAccepted] = useState(false);
  const wasOpen = useRef(false);
  const plan = getAccessPlan(planId);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setStep("offer");
      setPlanId("locked");
      setName(state.member.name);
      setEmail(state.member.email);
      setAccepted(false);
    }
    wasOpen.current = open;
  }, [open, state.member.name, state.member.email]);

  const openOffer = () => setOpen(true);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email.trim()) || !accepted) {
      toast.error("Enter your name and email, then accept the demo terms.");
      return;
    }
    completeDemoCheckout({ planId, name, email });
    setStep("complete");
  };

  return (
    <AllAccessOfferContext.Provider value={{ openOffer }}>
      {children}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="mobile-keyboard-safe max-h-[92dvh] overflow-y-auto rounded-t-3xl border-gold/25 bg-card p-0 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="mx-auto w-full max-w-xl p-5 sm:p-7">
            {step === "confirm" ? (
              <button
                type="button"
                onClick={() => setStep("offer")}
                className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" /> Back to membership
              </button>
            ) : null}
            <SheetHeader>
              <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-gold/10 text-gold">
                <Crown className="h-5 w-5" />
              </div>
              <SheetTitle className="pr-8 text-2xl font-black tracking-tight">
                {step === "complete" ? "Your demo membership is active" : "Get All Access"}
              </SheetTitle>
              <SheetDescription className="text-left leading-6">
                Interactive preview only. No charge, real membership, files, licenses, or emails are
                created.
              </SheetDescription>
            </SheetHeader>

            {step === "offer" ? (
              <div className="mt-5">
                <ul className="space-y-3">
                  {benefits.map((benefit) => (
                    <li key={benefit.text} className="flex items-center gap-3 text-sm">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-gold">
                        <benefit.icon className="h-4 w-4" />
                      </span>
                      <span>{benefit.text}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 rounded-2xl border border-gold/25 bg-gold/[0.06] p-4">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-gold">
                        Locked annual rate
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Standard membership $500/year
                      </p>
                    </div>
                    <p className="text-right">
                      <span className="block text-3xl font-black tabular-nums">$150</span>
                      <span className="text-xs text-muted-foreground">/year</span>
                    </p>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    Renew at $150/year while continuously active. Cancel anytime; access continues
                    through the paid term.
                  </p>
                </div>

                <details className="mt-4 rounded-xl border border-border bg-background/50 p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-gold">
                    Payment plans
                  </summary>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    Optional first-year installments. Both renew at $150/year on the first
                    anniversary.
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(["installments_3", "installments_6"] as const).map((id) => {
                      const option = getAccessPlan(id);
                      const selected = planId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setPlanId(id)}
                          className={cn(
                            "rounded-xl border p-3 text-left",
                            selected ? "border-gold bg-gold/[0.07]" : "border-border",
                          )}
                        >
                          <span className="flex items-center justify-between gap-2 text-sm font-bold">
                            {option.name}
                            {selected ? <Check className="h-4 w-4 text-gold" /> : null}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {option.summary}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {planId !== "locked" ? (
                    <button
                      type="button"
                      onClick={() => setPlanId("locked")}
                      className="mt-3 min-h-9 text-xs font-semibold text-gold underline underline-offset-4"
                    >
                      Choose $150 annual payment instead
                    </button>
                  ) : null}
                </details>

                <button
                  type="button"
                  onClick={() => setStep("confirm")}
                  className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-gold px-5 text-sm font-bold text-gold-foreground hover:bg-gold/90"
                >
                  Lock in my rate
                </button>
                <p className="mt-2 text-center text-[11px] text-muted-foreground">
                  {plan.summary} {plan.renewalTerm}
                </p>
              </div>
            ) : null}

            {step === "confirm" ? (
              <form onSubmit={submit} className="mt-5 space-y-4">
                <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-gold">{plan.name}</p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">{plan.summary}</p>
                    </div>
                    <p className="shrink-0 text-xl font-black tabular-nums">
                      {formatAccessMoney(plan.totalCents)}
                    </p>
                  </div>
                  <p className="mt-3 border-t border-gold/15 pt-3 text-xs leading-5 text-muted-foreground">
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
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-xs leading-relaxed text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(event) => setAccepted(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--gold)]"
                  />
                  <span>I understand this is a simulation with no payment or renewal.</span>
                </label>
                <button
                  type="submit"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 text-sm font-bold text-gold-foreground hover:bg-gold/90"
                >
                  <Check className="h-4 w-4" /> Confirm demo — $0 charged
                </button>
              </form>
            ) : null}

            {step === "complete" ? (
              <div className="mt-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold text-gold-foreground">
                  <Check className="h-7 w-7" />
                </div>
                <p className="mt-4 text-lg font-bold">Welcome, {name.trim()}.</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Your four My Access tasks are ready to explore.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    void navigate({ to: "/members" });
                  }}
                  className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-bold text-gold-foreground"
                >
                  Open My Access
                </button>
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </AllAccessOfferContext.Provider>
  );
}
