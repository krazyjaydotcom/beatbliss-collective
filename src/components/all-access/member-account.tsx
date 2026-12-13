import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bell, CalendarClock, CreditCard, Headphones } from "lucide-react";
import { toast } from "sonner";
import { formatAccessMoney } from "@/lib/all-access";
import { useAllAccess } from "@/lib/all-access-provider";
import { createAllAccessPortalSession } from "@/lib/all-access-payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { cn } from "@/lib/utils";

export function MemberAccount() {
  const { state, activeBenefits, cancelRenewal, refresh } = useAllAccess();
  const [busy, setBusy] = useState(false);
  const portal = useServerFn(createAllAccessPortalSession);
  const environment = getStripeEnvironment();
  const statusCopy = activeBenefits
    ? "New claims, one monthly question, and voting are available."
    : state.member.status === "delinquent"
      ? "A payment issue pauses new benefits. Your saved library and response history remain available."
      : state.member.status === "expired"
        ? "Your paid term has ended. Your saved library and response history remain available."
        : "Your membership benefits are not currently active.";

  const cancel = async () => {
    if (
      !window.confirm(
        "Stop the next annual renewal? Benefits continue through the current paid year.",
      )
    )
      return;
    setBusy(true);
    const result = await cancelRenewal(environment);
    setBusy(false);
    if (result.ok) toast.success(result.message);
    else toast.error(result.message);
  };
  const openPortal = async () => {
    setBusy(true);
    const result = await portal({
      data: { returnUrl: `${window.location.origin}/members`, environment },
    });
    setBusy(false);
    if ("error" in result) toast.error(result.error);
    else window.open(result.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section
        aria-labelledby="account-heading"
        className="rounded-2xl border border-primary/25 bg-card p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Headphones className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 id="account-heading" className="text-2xl font-black tracking-tight sm:text-3xl">
              My Account
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{state.member.email}</p>
          </div>
        </div>
        <div className="mt-5 border-t border-border pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{state.member.name}</h2>
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider",
                activeBenefits
                  ? "bg-action text-primary-foreground"
                  : "bg-secondary text-muted-foreground",
              )}
            >
              {state.member.status}
              {state.member.status === "active" && !state.member.eligible ? " · ineligible" : ""}
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Locked Annual · {statusCopy}
          </p>
          {state.member.renewalAt ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="h-3.5 w-3.5" />
              {state.member.paymentKind === "one_time"
                ? `One-time access through ${new Date(state.member.renewalAt).toLocaleDateString()} · manual renewal required`
                : state.member.autoRenew
                  ? `Renews ${new Date(state.member.renewalAt).toLocaleDateString()} at $97.00`
                  : `Renewal off · access through ${new Date(state.member.renewalAt).toLocaleDateString()}`}
            </p>
          ) : null}
          {state.member.status !== "none" ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={openPortal}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-xs font-semibold"
              >
                <CreditCard className="h-4 w-4" /> Manage billing with Stripe
              </button>
              {state.member.autoRenew ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={cancel}
                  className="min-h-11 rounded-lg border border-border px-4 text-xs font-semibold"
                >
                  Cancel next renewal
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Payment history</h2>
        {state.payments.length ? (
          <ul className="mt-3 space-y-2">
            {state.payments.map((payment) => (
              <li
                key={payment.id}
                className="flex items-center justify-between rounded-lg bg-secondary/60 px-3 py-2 text-xs"
              >
                <span>
                  {new Date(payment.paidAt).toLocaleDateString()} ·{" "}
                  {payment.kind === "one_time" ? "One annual payment" : "Annual card billing"}
                </span>
                <strong className="text-primary">{formatAccessMoney(payment.amountCents)}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No verified All Access payments yet.</p>
        )}
      </section>
      <section
        aria-labelledby="alerts-heading"
        className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="alerts-heading" className="flex items-center gap-2 text-lg font-semibold">
            <Bell className="h-5 w-5 text-primary" /> In-app alerts
          </h2>
          <button
            type="button"
            onClick={() => void refresh()}
            className="text-xs text-foreground underline"
          >
            Refresh
          </button>
        </div>
        {state.notifications.length ? (
          <ul className="mt-3 space-y-2">
            {state.notifications.map((notification) => (
              <li
                key={notification.id}
                className="rounded-lg bg-secondary/60 px-3 py-2 text-xs leading-5 text-muted-foreground"
              >
                {notification.body}
                <time className="mt-1 block text-[10px]">
                  {new Date(notification.createdAt).toLocaleString()}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No membership alerts yet.</p>
        )}
      </section>
    </div>
  );
}
