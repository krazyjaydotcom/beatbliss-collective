import { Bell, CalendarClock, Crown } from "lucide-react";
import { formatAccessMoney, getAccessPlan, type AccessMembershipStatus } from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";
import { cn } from "@/lib/utils";

function statusCopy(status: AccessMembershipStatus): string {
  if (status === "active")
    return "New claims, one monthly question, and voting are available while eligible.";
  if (status === "delinquent")
    return "Payment delinquency suspends new benefits. Your saved library and response history remain available.";
  if (status === "expired")
    return "Membership benefits have expired. Your saved library and response history remain available.";
  return "Activate the local demo to try member claims, questions, and voting.";
}

export function MemberAccount() {
  const { state, activeBenefits, setDemoStatus, cancelDemoRenewal } = useAllAccessDemo();
  const plan = getAccessPlan(state.member.planId);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section
        aria-labelledby="account-heading"
        className="rounded-2xl border border-gold/25 bg-card p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/10">
            <Crown className="h-5 w-5 text-gold" />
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
                  ? "bg-gold text-gold-foreground"
                  : "bg-secondary text-muted-foreground",
              )}
            >
              {state.member.status}
              {state.member.status === "active" && !state.member.eligible ? " · ineligible" : ""}
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {plan.name} · {statusCopy(state.member.status)}
          </p>
          {state.member.renewalAt ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="h-3.5 w-3.5" />{" "}
              {state.member.autoRenew
                ? `Demo renews ${new Date(state.member.renewalAt).toLocaleDateString()} at ${formatAccessMoney(plan.renewalCents)}`
                : `Renewal off · demo access through ${new Date(state.member.renewalAt).toLocaleDateString()}`}
            </p>
          ) : null}
        </div>
        <details className="mt-5 rounded-xl border border-border bg-background/50 p-3">
          <summary className="cursor-pointer text-xs font-semibold text-gold">
            Demo account controls
          </summary>
          <p className="mt-2 text-xs text-muted-foreground">
            Test suspension, expiry, and cancellation without touching any account or billing
            record.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["active", "delinquent", "expired"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setDemoStatus(status)}
                className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold capitalize hover:border-gold/50"
              >
                Simulate {status}
              </button>
            ))}
            {state.member.status === "active" && state.member.autoRenew ? (
              <button
                type="button"
                onClick={cancelDemoRenewal}
                className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:border-gold/50"
              >
                Cancel demo renewal
              </button>
            ) : null}
          </div>
        </details>
      </section>
      <section
        aria-labelledby="alerts-heading"
        className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <h2 id="alerts-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Bell className="h-5 w-5 text-gold" /> In-app alerts
        </h2>
        {state.notifications.length ? (
          <ul className="mt-3 space-y-2">
            {state.notifications.map((notification) => (
              <li
                key={notification.id}
                className="rounded-lg bg-secondary/60 px-3 py-2 text-xs leading-5 text-muted-foreground"
              >
                {notification.body}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No demo alerts yet.</p>
        )}
      </section>
    </div>
  );
}
