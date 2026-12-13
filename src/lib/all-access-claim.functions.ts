import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createStripeClient } from "@/lib/stripe.server";

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{32,80}$/);

async function attachClaimToUser(token: string, userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pending, error } = await supabaseAdmin.rpc("claim_all_access_pending", {
    p_token: token,
    p_user_id: userId,
  });
  if (error || !pending) throw new Error(error?.message ?? "This purchase could not be claimed");
  const claim = pending as unknown as {
    payment_kind: "card_subscription" | "one_time";
    payment_environment: "sandbox" | "live";
    stripe_customer_id: string;
    stripe_subscription_id: string | null;
  };
  if (claim.payment_kind === "card_subscription" && claim.stripe_subscription_id) {
    const stripe = createStripeClient(claim.payment_environment);
    await stripe.customers.update(claim.stripe_customer_id, { metadata: { userId } });
    const updated = await stripe.subscriptions.update(claim.stripe_subscription_id, {
      metadata: {
        source: "krazyjay_all_access",
        planId: "locked",
        billingKind: "card_subscription",
        userId,
      },
    });
    const { syncAllAccessMembership } = await import("@/lib/all-access-webhook.server");
    await syncAllAccessMembership(stripe, supabaseAdmin, updated, claim.payment_environment);
  }
  return pending;
}

export const validateAllAccessClaim = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ token: tokenSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: claim } = await supabaseAdmin
      .from("all_access_pending_claims")
      .select("email,payment_kind,claimed_at")
      .eq("token", data.token)
      .maybeSingle();
    if (!claim) return { valid: false as const };
    return {
      valid: true as const,
      email: claim.email,
      paymentKind: claim.payment_kind,
      alreadyClaimed: Boolean(claim.claimed_at),
    };
  });

export const claimAllAccessAccount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        token: tokenSchema,
        password: z.string().min(8).max(128),
        name: z.string().trim().min(2).max(100),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pending } = await supabaseAdmin
      .from("all_access_pending_claims")
      .select("email,claimed_at")
      .eq("token", data.token)
      .maybeSingle();
    if (!pending || pending.claimed_at)
      throw new Error("This claim link is invalid or already used.");
    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: pending.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { display_name: data.name, full_name: data.name },
    });
    if (createError || !created.user?.id) {
      const message = createError?.message?.toLowerCase() ?? "";
      if (
        message.includes("already") ||
        message.includes("registered") ||
        message.includes("exists")
      ) {
        throw new Error("An account already uses this email. Log in, then open this link again.");
      }
      throw new Error(createError?.message ?? "Your account could not be created.");
    }
    const userId = created.user.id;
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({
        email: pending.email,
        display_name: data.name,
        full_name: data.name,
      })
      .eq("id", userId);
    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error("Your member profile could not be prepared.");
    }
    try {
      await attachClaimToUser(data.token, userId);
    } catch (error) {
      console.error("All Access account needs claim completion", error);
      throw new Error(
        "Your account was created. Log in and open this link again to finish linking your purchase.",
      );
    }
    return { claimed: true, email: pending.email };
  });

export const linkAllAccessPurchase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: tokenSchema }).parse(input))
  .handler(async ({ data, context }) => {
    await attachClaimToUser(data.token, context.userId);
    return { claimed: true };
  });
