import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, Headphones, FileMusic, MessageCircleQuestion, Vote } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import {
  createAllAccessCheckout,
  createMemberAllAccessCheckout,
  getAllAccessCheckoutOptions,
} from "@/lib/all-access-payments.functions";
import { useAllAccess } from "@/lib/all-access-provider";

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
  const { user } = useAuth();
  const { activeBenefits } = useAllAccess();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [billingKind, setBillingKind] = useState<"card_subscription" | "one_time" | null>(null);
  const [guestEmail, setGuestEmail] = useState("");
  const environment = getStripeEnvironment();
  const getOptions = useServerFn(getAllAccessCheckoutOptions);
  const createGuest = useServerFn(createAllAccessCheckout);
  const createMember = useServerFn(createMemberAllAccessCheckout);
  const optionsQuery = useQuery({
    queryKey: ["all-access", "checkout-options", environment],
    queryFn: () => getOptions({ data: { environment } }),
    enabled: open,
    retry: false,
  });

  const openOffer = () => {
    setBillingKind(null);
    setOpen(true);
  };
  const fetchClientSecret = useCallback(async () => {
    if (!billingKind) throw new Error("Choose a billing option first.");
    const input = { billingKind, returnUrl: `${window.location.origin}/access`, environment };
    const result = user
      ? await createMember({ data: input })
      : await createGuest({ data: { ...input, email: guestEmail.trim().toLowerCase() } });
    if ("error" in result) throw new Error(result.error);
    return result.clientSecret;
  }, [billingKind, environment, user, guestEmail, createGuest, createMember]);

  return (
    <AllAccessOfferContext.Provider value={{ openOffer }}>
      {children}
      <Sheet
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setBillingKind(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="mobile-keyboard-safe max-h-[94dvh] overflow-y-auto rounded-t-3xl border-primary/25 bg-card p-0 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="mx-auto w-full max-w-xl p-5 sm:p-7">
            {billingKind ? (
              <button
                type="button"
                onClick={() => setBillingKind(null)}
                className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" /> Back to billing options
              </button>
            ) : null}
            <SheetHeader>
              <div className="mb-1 flex h-11 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Headphones className="h-5 w-5" />
              </div>
              <SheetTitle className="pr-8 text-2xl font-black tracking-tight">
                {billingKind ? "Complete with Stripe" : "Get All Access"}
              </SheetTitle>
              <SheetDescription className="text-left leading-6">
                {billingKind === "one_time"
                  ? "One $97 annual payment. Stripe shows only available payment methods and any provider terms. Manual renewal is required."
                  : billingKind
                    ? "$97 annual card membership. Stripe manages your yearly renewal."
                    : "Unlimited eligible beats · Ask Jay monthly · Vote"}
              </SheetDescription>
            </SheetHeader>

            {!billingKind ? (
              <div className="mt-5">
                <ul className="space-y-3">
                  {benefits.map((benefit) => (
                    <li key={benefit.text} className="flex items-center gap-3 text-sm">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                        <benefit.icon className="h-4 w-4" />
                      </span>
                      <span>{benefit.text}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 rounded-2xl border border-primary/25 bg-primary/[0.06] p-4">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        Locked annual rate
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Standard membership $500/year
                      </p>
                    </div>
                    <p className="text-right">
                      <span className="block text-3xl font-black tabular-nums">$97</span>
                      <span className="text-xs text-muted-foreground">/year</span>
                    </p>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    Initial term and renewals are $97 while continuously active. Cancel card renewal
                    anytime; access continues through the paid year.
                  </p>
                </div>
                {activeBenefits ? (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void navigate({ to: "/members" });
                    }}
                    className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-action px-5 text-sm font-bold text-primary-foreground"
                  >
                    <Check className="h-4 w-4" /> Open My Access
                  </button>
                ) : optionsQuery.isLoading ? (
                  <p className="mt-5 text-center text-sm text-muted-foreground">
                    Checking secure checkout availability…
                  </p>
                ) : optionsQuery.isError || !optionsQuery.data?.enabled ? (
                  <section className="mt-5 rounded-xl border border-border bg-secondary/50 p-4 text-center text-sm">
                    <p
                      role={optionsQuery.isError ? "alert" : "status"}
                      className="font-semibold text-foreground"
                    >
                      {optionsQuery.isError
                        ? "Checkout availability could not be loaded."
                        : "Enrollment is currently closed."}
                    </p>
                    <p className="mt-2 text-muted-foreground">
                      Existing members can still log in to their library and My Access.
                    </p>
                    {optionsQuery.isError ? (
                      <button
                        type="button"
                        onClick={() => void optionsQuery.refetch()}
                        className="mt-3 min-h-11 rounded-lg border border-border px-4 font-semibold"
                      >
                        Try again
                      </button>
                    ) : null}
                    <Link
                      to={user ? "/members" : "/login"}
                      search={user ? {} : { redirect: "/members" }}
                      onClick={() => setOpen(false)}
                      className="mt-4 flex min-h-11 items-center justify-center rounded-xl bg-action px-4 font-bold text-primary-foreground"
                    >
                      {user ? "Open My Access" : "Existing member? Log in"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        void navigate({ to: "/", search: (previous) => previous });
                      }}
                      className="mt-2 flex min-h-11 w-full items-center justify-center rounded-xl border border-border font-semibold"
                    >
                      Back to beats
                    </button>
                  </section>
                ) : (
                  <div className="mt-5 space-y-3">
                    {!user ? (
                      <label className="block text-left text-xs font-semibold">
                        Email for your purchase and account link
                        <input
                          required
                          type="email"
                          autoComplete="email"
                          value={guestEmail}
                          onChange={(event) => setGuestEmail(event.target.value)}
                          placeholder="you@example.com"
                          className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal"
                        />
                      </label>
                    ) : null}
                    <button
                      type="button"
                      disabled={
                        !optionsQuery.data.cardAvailable ||
                        (!user && !/^\S+@\S+\.\S+$/.test(guestEmail.trim()))
                      }
                      onClick={() => setBillingKind("card_subscription")}
                      className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-action px-5 text-sm font-bold text-primary-foreground hover:bg-action/90 disabled:opacity-45"
                    >
                      Lock in my rate — $97/year by card
                    </button>
                    <p className="text-center text-[11px] leading-5 text-muted-foreground">
                      Auto-renews annually at $97 while active. Cancel anytime; access continues
                      through the paid term.
                    </p>
                    {optionsQuery.data.payLaterAvailable ? (
                      <div className="border-t border-border pt-3">
                        <button
                          type="button"
                          disabled={!user && !/^\S+@\S+\.\S+$/.test(guestEmail.trim())}
                          onClick={() => setBillingKind("one_time")}
                          className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-primary/35 px-5 text-sm font-bold text-primary hover:bg-primary/10 disabled:opacity-45"
                        >
                          One annual payment / pay later with Stripe
                        </button>
                        <p className="mt-2 text-center text-[11px] leading-5 text-muted-foreground">
                          Klarna or Afterpay appears only when Stripe and the provider offer it for
                          your purchase. Approval and provider terms are not guaranteed. Full
                          membership price: $97. No auto-renewal; manually renew at $97 while
                          active.
                        </p>
                      </div>
                    ) : null}
                    {!user ? (
                      <p className="text-center text-[11px] text-muted-foreground">
                        New here? Stripe collects your email, then your purchase delivers a private
                        account link.{" "}
                        <Link
                          to="/login"
                          search={{ redirect: "/members" }}
                          onClick={() => setOpen(false)}
                          className="text-foreground underline"
                        >
                          Existing members can log in first.
                        </Link>
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 min-h-116 overflow-hidden rounded-2xl border border-border bg-background">
                <EmbeddedCheckoutProvider
                  key={billingKind}
                  stripe={getStripe()}
                  options={{ fetchClientSecret }}
                >
                  <EmbeddedCheckout />
                </EmbeddedCheckoutProvider>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </AllAccessOfferContext.Provider>
  );
}
