import { createFileRoute } from "@tanstack/react-router";
import type Stripe from "stripe";
import { createStripeClient, getWebhookSecret } from "@/lib/stripe.server";
import { handleAllAccessStripeEvent } from "@/lib/all-access-webhook.server";

/** Optional dedicated endpoint; the existing registered payments webhook uses the same verified handler. */
export const Route = createFileRoute("/api/public/payments/all-access-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = new URL(request.url).searchParams.get("env");
        if (env !== "sandbox" && env !== "live")
          return new Response("Invalid environment", { status: 400 });
        const signature = request.headers.get("stripe-signature");
        if (!signature) return new Response("Missing signature", { status: 400 });
        const body = await request.text();
        const stripe = createStripeClient(env);
        let event: Stripe.Event;
        try {
          event = await stripe.webhooks.constructEventAsync(body, signature, getWebhookSecret(env));
        } catch {
          return new Response("Invalid signature", { status: 401 });
        }
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await handleAllAccessStripeEvent(
            event,
            env,
            stripe,
            supabaseAdmin,
            new URL(request.url).origin,
          );
          return Response.json({ received: true });
        } catch (error) {
          console.error("All Access webhook retry required", error);
          return new Response("Retry membership fulfillment", { status: 500 });
        }
      },
    },
  },
});
