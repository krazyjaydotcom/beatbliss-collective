import type Stripe from "stripe";

/** Dahlia moved invoice.subscription under parent; retain old webhook compatibility. */
export function allAccessInvoiceSubscription(invoice: Stripe.Invoice): string | null {
  const legacy = invoice as unknown as { subscription?: string | Stripe.Subscription | null };
  const reference = invoice.parent?.subscription_details?.subscription ?? legacy.subscription;
  return typeof reference === "string" ? reference : (reference?.id ?? null);
}
