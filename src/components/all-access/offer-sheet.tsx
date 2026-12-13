import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Headphones, FileMusic, MessageCircleQuestion, Vote, ArrowLeft } from "lucide-react";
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
import {
  advanceReveal,
  maySubmitReveal,
  revealContactSchema,
  type RevealContact,
} from "@/lib/secret-reveal";

type OfferValue = { tapLogo: () => void };
const OfferContext = createContext<OfferValue | null>(null);
export function useAllAccessOffer() {
  const context = useContext(OfferContext);
  if (!context) throw new Error("Offer provider missing");
  return context;
}
const benefits = [
  { icon: FileMusic, text: "Eligible beats with Unlimited WAV+MP3 licenses." },
  { icon: MessageCircleQuestion, text: "Ask Jay one private career question monthly." },
  { icon: Vote, text: "Vote on next month’s production styles." },
];

export function AllAccessOfferProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { state } = useAllAccess();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const sequence = useRef({ count: 0, lastAt: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof RevealContact, string>>>({});
  const [error, setError] = useState("");
  const [billingKind, setBillingKind] = useState<"card_subscription" | "one_time">(
    "card_subscription",
  );
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const environment = getStripeEnvironment();
  const optionsFn = useServerFn(getAllAccessCheckoutOptions);
  const guestFn = useServerFn(createAllAccessCheckout);
  const memberFn = useServerFn(createMemberAllAccessCheckout);
  const options = useQuery({
    queryKey: ["all-access", "checkout-options", environment],
    queryFn: () => optionsFn({ data: { environment } }),
    enabled: open,
    retry: false,
  });
  const resetSequence = useCallback(() => {
    sequence.current = { count: 0, lastAt: 0 };
    if (timer.current) clearTimeout(timer.current);
  }, []);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function tapLogo() {
    if (open) return;
    const next = advanceReveal(sequence.current, Date.now());
    sequence.current = next.sequence;
    if (timer.current) clearTimeout(timer.current);
    if (next.reveal) {
      resetSequence();
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setContact({ name: user ? state.member.name : "", email: user?.email ?? "", phone: "" });
      setOpen(true);
    } else timer.current = setTimeout(resetSequence, 10_000);
  }
  function close(next: boolean) {
    if (next) return;
    setOpen(false);
    resetSequence();
    setContact({ name: "", email: "", phone: "" });
    setErrors({});
    setError("");
    setClientSecret(null);
    setBillingKind("card_subscription");
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    // Closed enrollment never transmits or persists contact information.
    if (!maySubmitReveal(options.data?.enabled === true, pending)) return;
    const parsed = revealContactSchema.safeParse(contact);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      setErrors({
        ...(fields.name?.[0] ? { name: fields.name[0] } : {}),
        ...(fields.email?.[0] ? { email: fields.email[0] } : {}),
        ...(fields.phone?.[0] ? { phone: fields.phone[0] } : {}),
      });
      return;
    }
    setErrors({});
    setError("");
    setPending(true);
    try {
      const input = {
        billingKind,
        returnUrl: `${window.location.origin}/access`,
        environment,
        contact: parsed.data,
      };
      const result = user
        ? await memberFn({ data: input })
        : await guestFn({ data: { ...input, email: parsed.data.email } });
      if ("error" in result) setError(result.error);
      else setClientSecret(result.clientSecret);
    } catch {
      setError("Checkout could not be opened. Please try again.");
    } finally {
      setPending(false);
    }
  }
  const enabled = options.data?.enabled === true;
  const hasMembership = Boolean(user && state.member.status === "active");
  return (
    <OfferContext.Provider value={{ tapLogo }}>
      {children}
      <Sheet open={open} onOpenChange={close}>
        <SheetContent
          side="bottom"
          onEscapeKeyDown={(event) => event.stopPropagation()}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
          className="[&>button]:size-11 mobile-keyboard-safe max-h-[94dvh] overflow-y-auto rounded-t-3xl border-primary/30 bg-card p-0 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="mx-auto max-w-lg px-5 py-4 sm:p-6">
            <SheetHeader className="text-left">
              <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-primary">
                <Headphones className="h-5 w-5" /> KRAZYJAY ALL ACCESS
              </div>
              <SheetTitle className="pr-8 text-3xl font-black">You’re in luck.</SheetTitle>
              <SheetDescription className="text-left">
                Your next move. One locked annual rate.
              </SheetDescription>
            </SheetHeader>
            {clientSecret ? (
              <>
                <button
                  type="button"
                  onClick={() => setClientSecret(null)}
                  className="my-3 inline-flex min-h-11 items-center gap-2 text-sm"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to your details
                </button>
                <EmbeddedCheckoutProvider stripe={getStripe()} options={{ clientSecret }}>
                  <EmbeddedCheckout />
                </EmbeddedCheckoutProvider>
              </>
            ) : (
              <>
                <div className="my-3 flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/10 p-3">
                  <strong className="shrink-0 whitespace-nowrap text-3xl font-black">
                    $97<span className="text-sm">/year</span>
                    <span className="block text-xs font-bold text-primary">Locked annual rate</span>
                  </strong>
                  <span className="ml-auto text-right text-[11px] text-muted-foreground">
                    <span className="line-through">$500</span> standard/year
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {benefits.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex gap-2 text-[13px] leading-5">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
                {hasMembership ? (
                  <Link
                    to="/members"
                    onClick={() => close(false)}
                    className="mt-5 flex min-h-11 items-center justify-center rounded-xl bg-action font-bold text-primary-foreground"
                  >
                    Open My Access
                  </Link>
                ) : (
                  <form
                    noValidate
                    onSubmit={submit}
                    className="ph-no-capture rr-block mt-3 space-y-2"
                    data-private="true"
                    data-hj-suppress="true"
                    onChange={(event) => event.stopPropagation()}
                    onInput={(event) => event.stopPropagation()}
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(
                        [
                          {
                            key: "name",
                            label: "Full name / artist name",
                            type: "text",
                            auto: "name",
                            mode: "text",
                            max: 160,
                          },
                          {
                            key: "email",
                            label: "Email",
                            type: "email",
                            auto: "email",
                            mode: "email",
                            max: 254,
                          },
                          {
                            key: "phone",
                            label: "Phone number",
                            type: "tel",
                            auto: "tel",
                            mode: "tel",
                            max: 30,
                          },
                        ] as const
                      ).map((field) => (
                        <div
                          key={field.key}
                          className={field.key === "name" ? "sm:col-span-2" : ""}
                        >
                          <label htmlFor={`reveal-${field.key}`} className="text-xs font-semibold">
                            {field.label}
                          </label>
                          <input
                            id={`reveal-${field.key}`}
                            name={field.key}
                            type={field.type}
                            inputMode={field.mode}
                            autoComplete={field.auto}
                            maxLength={field.max}
                            required
                            value={contact[field.key]}
                            onChange={(event) =>
                              setContact((previous) => ({
                                ...previous,
                                [field.key]: event.target.value,
                              }))
                            }
                            aria-invalid={Boolean(errors[field.key])}
                            aria-describedby={
                              errors[field.key] ? `reveal-${field.key}-error` : undefined
                            }
                            className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-base"
                          />
                          {errors[field.key] ? (
                            <p
                              role="alert"
                              id={`reveal-${field.key}-error`}
                              className="mt-1 text-xs text-destructive"
                            >
                              {errors[field.key]}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] leading-4 text-muted-foreground">
                      For your checkout and account only. No password or marketing signup.
                    </p>
                    {enabled && options.data?.payLaterAvailable ? (
                      <fieldset className="space-y-1 text-xs">
                        <legend className="font-semibold">Payment choice</legend>
                        <label className="flex min-h-11 items-center gap-2">
                          <input
                            type="radio"
                            name="billing"
                            checked={billingKind === "card_subscription"}
                            onChange={() => setBillingKind("card_subscription")}
                          />{" "}
                          Annual card membership
                        </label>
                        <label className="flex min-h-11 items-center gap-2">
                          <input
                            type="radio"
                            name="billing"
                            checked={billingKind === "one_time"}
                            onChange={() => setBillingKind("one_time")}
                          />{" "}
                          One annual payment / eligible Stripe pay later
                        </label>
                      </fieldset>
                    ) : null}
                    <p className="text-[11px] leading-4 text-muted-foreground">
                      {billingKind === "card_subscription"
                        ? "Card: $97 today and auto-renews yearly at $97 while continuously active. Cancel the next renewal anytime; benefits last through your paid year."
                        : "One-time: full annual price $97, no automatic renewal. Manually renew at $97 while continuously active. Stripe shows Klarna/Afterpay only when eligible; approval and provider terms are not guaranteed."}
                    </p>
                    <details className="text-[11px] text-muted-foreground">
                      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
                        About eligible Stripe pay later
                      </summary>
                      <p className="leading-4">
                        Separate one-time annual checkout costs $97 and does not auto-renew.
                        Manually renew at $97 while continuously active. Klarna or Afterpay appears
                        only when Stripe and the provider offer it; approval and provider terms are
                        not guaranteed. No in-house installments.
                      </p>
                    </details>
                    {!enabled ? (
                      <p
                        role={options.isError ? "alert" : "status"}
                        className="text-xs font-semibold text-foreground"
                      >
                        {options.isLoading
                          ? "Checking availability…"
                          : options.isError
                            ? "Availability could not be checked. Nothing will be submitted."
                            : "Enrollment is closed. Preview only — your details won’t be submitted or saved."}
                      </p>
                    ) : null}
                    {error ? (
                      <p role="alert" className="text-sm text-destructive">
                        {error}
                      </p>
                    ) : null}
                    <button
                      type="submit"
                      disabled={
                        !maySubmitReveal(enabled, pending) ||
                        (billingKind === "card_subscription" && !options.data?.cardAvailable)
                      }
                      className="flex h-12 w-full items-center justify-center rounded-xl bg-action text-sm font-bold text-primary-foreground disabled:opacity-45"
                    >
                      {pending ? "Opening secure checkout…" : "Lock in my rate — $97/year"}
                    </button>
                  </form>
                )}
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="mt-2 min-h-11 w-full rounded-xl text-sm font-semibold text-muted-foreground"
                >
                  Back to beats
                </button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </OfferContext.Provider>
  );
}
