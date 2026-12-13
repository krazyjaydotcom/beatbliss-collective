/* eslint-disable @typescript-eslint/no-explicit-any -- the existing email log is an audited server-side DTO. */
import { EmailAPIError, sendLovableEmail } from "@lovable.dev/email-js";

/** Transactional, one-person account delivery for a paid All Access purchase. */
export async function queueAllAccessClaimEmail(options: {
  email: string;
  token: string;
  sessionId: string;
  origin: string;
}): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const messageId = `all_access_claim_${options.sessionId}`;
  const { data: existing } = await (supabaseAdmin as any)
    .from("email_send_log")
    .select("id,status")
    .eq("message_id", messageId)
    .in("status", ["sent", "suppressed"])
    .maybeSingle();
  if (existing) return;
  const url = `${options.origin.replace(/\/+$/, "")}/access/claim/${options.token}`;
  const payload = {
    to: options.email,
    from: "MYBEATCATALOG <noreply@notify.krazyjay.com>",
    sender_domain: "notify.krazyjay.com",
    subject: "Your KRAZYJAY ALL ACCESS account link",
    html: `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#18181b"><h1>Your All Access purchase is confirmed.</h1><p>Create your password to open your member library, monthly question, and voting.</p><p><a href="${url}" style="display:inline-block;background:#c79b45;color:#111;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold">Claim my All Access account</a></p><p>This one-time link belongs to ${options.email}. If you already have an account, log in with that email before opening it.</p><p>${url}</p></body></html>`,
    text: `Your All Access purchase is confirmed. Claim your account: ${url}`,
    purpose: "transactional" as const,
    label: "all_access_claim",
    idempotency_key: messageId,
  };
  const log = async (status: "sent" | "suppressed" | "failed", errorMessage?: string) => {
    await (supabaseAdmin as any).from("email_send_log").insert({
      message_id: messageId,
      template_name: "all_access_claim",
      recipient_email: options.email,
      status,
      error_message: errorMessage ?? null,
      metadata: { session_id: options.sessionId },
    });
  };
  try {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("Email service is not configured");
    const result = await sendLovableEmail(payload, {
      apiKey,
      sendUrl: process.env["LOVABLE_SEND_URL"],
    });
    if (result.status === "suppressed" || result.status === "recipient_suppressed") {
      await log("suppressed", "Recipient is suppressed");
      return;
    }
    if (!result.success) throw new Error("Email service did not accept delivery");
    await log("sent");
  } catch (error) {
    if (error instanceof EmailAPIError && error.code === "recipient_suppressed") {
      await log("suppressed", "Recipient is suppressed");
      return;
    }
    await log("failed", error instanceof Error ? error.message : "Email failed");
    throw error;
  }
}
