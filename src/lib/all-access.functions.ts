/* eslint-disable @typescript-eslint/no-explicit-any -- undeployed tables are intentionally absent from generated Cloud types. */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { easternMonthKey, isSafeMusicLink } from "@/lib/all-access";

/** Production server boundaries for the undeployed schema in db/all-access-preview.sql. */
export const getMyAllAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase as any;
    const [membership, claims, questions, ballots, notifications] = await Promise.all([
      sb.from("all_access_memberships").select("*").eq("user_id", context.userId).maybeSingle(),
      sb
        .from("all_access_claims")
        .select("*,purchase_licenses(*)")
        .eq("user_id", context.userId)
        .order("claimed_at", { ascending: false })
        .limit(500),
      sb
        .from("all_access_questions")
        .select("*,all_access_replies(*)")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(120),
      sb
        .from("all_access_ballots")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(24),
      sb
        .from("all_access_notifications")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    for (const result of [membership, claims, questions, ballots, notifications])
      if (result.error) throw new Error("All Access data could not be loaded");
    return {
      membership: membership.data,
      claims: claims.data ?? [],
      questions: questions.data ?? [],
      ballots: ballots.data ?? [],
      notifications: notifications.data ?? [],
    };
  });

export const askAllAccessQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        category: z.enum([
          "Release strategy",
          "Creative direction",
          "Marketing",
          "Career guidance",
          "Studio & production",
        ]),
        body: z.string().trim().min(12).max(2000),
        musicLink: z.string().trim().max(2048).refine(isSafeMusicLink),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const period = easternMonthKey(new Date());
    const { data: question, error } = await (context.supabase as any)
      .from("all_access_questions")
      .insert({
        user_id: context.userId,
        period_key: period,
        category: data.category,
        body: data.body,
        music_link: data.musicLink || null,
        credit_used: true,
      })
      .select("*")
      .single();
    if (error)
      throw new Error(
        "This month's question is unavailable or your membership is not currently eligible",
      );
    return question;
  });

export const submitAllAccessBallot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        styles: z
          .array(z.enum(["SWAC/Marching Band", "Southern Soul", "R&B", "Memphis Trap"]))
          .min(1)
          .max(3)
          .refine((styles) => new Set(styles).size === styles.length),
        suggestion: z.string().trim().max(280),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: ballot, error } = await (context.supabase as any).rpc(
      "submit_all_access_ballot",
      { p_styles: data.styles, p_suggestion: data.suggestion },
    );
    if (error) throw new Error(error.message);
    return ballot;
  });

export const claimAllAccessBeat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ beatId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    // The security-definer RPC atomically checks current benefits and the unique
    // member/beat claim before issuing exactly one canonical Unlimited license.
    const { data: license, error } = await (context.supabase as any).rpc("claim_all_access_beat", {
      p_beat_id: data.beatId,
    });
    if (error || !license) throw new Error(error?.message ?? "This beat could not be claimed");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: beat, error: beatError } = await (supabaseAdmin as any)
      .from("beats")
      .select("id,audio_url,audio_url_wav,stems_url,landing_slug")
      .eq("id", data.beatId)
      .single();
    if (beatError || !beat) throw new Error("Claim saved, but delivery files could not be loaded");
    const { queueBuyerPurchaseEmail } = await import("@/lib/beat-landing-email.server");
    await queueBuyerPurchaseEmail({
      to: license.email,
      buyerName: license.buyer_name,
      purchasedAt: license.created_at,
      beatTitle: license.beat_title,
      licenseTier: "unlimited",
      downloadUrl: beat.audio_url,
      wavUrl: beat.audio_url_wav,
      stemsUrl: null,
      amountCents: 0,
      sessionId: license.stripe_session_id,
      beatSlug: beat.landing_slug,
      agreementCode: license.agreement_code,
      creditSnapshot: license.credit_snapshot,
      downloadPageUrl: license.short_code
        ? `https://mybeatcatalog.com/d/${license.short_code}`
        : `https://mybeatcatalog.com/download/${license.download_token}`,
    });
    return license;
  });

export const replyAllAccessQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        questionId: z.string().uuid(),
        kind: z.enum(["written", "voice"]),
        body: z.string().trim().max(4000),
        audioBase64: z.string().max(2_100_000).optional(),
        audioMime: z.enum(["audio/webm", "audio/mp4", "audio/ogg"]).optional(),
        durationSeconds: z.number().int().min(1).max(90).optional(),
      })
      .refine((value) =>
        value.kind === "written"
          ? value.body.length > 0 && !value.audioBase64
          : Boolean(value.audioBase64 && value.audioMime && value.durationSeconds),
      )
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: question, error: questionError } = await (supabaseAdmin as any)
      .from("all_access_questions")
      .select("id,user_id,category")
      .eq("id", data.questionId)
      .single();
    if (questionError || !question) throw new Error("Question not found");
    let voicePath: string | null = null;
    if (data.kind === "voice") {
      const bytes = Buffer.from(data.audioBase64!, "base64");
      if (!bytes.length || bytes.length > 1_500_000) throw new Error("Invalid voice reply size");
      voicePath = `${question.user_id}/${question.id}/${crypto.randomUUID()}`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("all-access-voice")
        .upload(voicePath, bytes, { contentType: data.audioMime, upsert: false });
      if (uploadError) throw new Error("Voice reply could not be stored");
    }
    const { data: reply, error } = await (supabaseAdmin as any)
      .from("all_access_replies")
      .insert({
        question_id: question.id,
        kind: data.kind,
        body: data.body,
        voice_path: voicePath,
        duration_seconds: data.durationSeconds ?? null,
      })
      .select("*")
      .single();
    if (error) throw new Error("Reply could not be saved");
    await (supabaseAdmin as any).from("all_access_notifications").insert({
      user_id: question.user_id,
      body: "KRAZYJAY replied to your private All Access question.",
    });
    return {
      reply,
      emailPreview: {
        sent: false,
        subject: `KRAZYJAY replied to your ${question.category} question`,
        body: data.kind === "written" ? data.body : "You have a voice reply in the Members Hub.",
      },
    };
  });

export const restoreAllAccessQuestionCredit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ questionId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any)
      .from("all_access_questions")
      .update({ credit_used: false })
      .eq("id", data.questionId);
    if (error) throw new Error("Question credit could not be restored");
    return { restored: true };
  });

export const adminSetAllAccessMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        status: z.enum(["none", "active", "delinquent", "expired"]),
        benefitsEligible: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any)
      .from("all_access_memberships")
      .update({
        status: data.status,
        benefits_eligible: data.benefitsEligible,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", data.userId);
    if (error) throw new Error("Membership could not be updated");
    return { saved: true };
  });

export const getAllAccessPollResults = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ period: z.string().regex(/^\d{4}-\d{2}$/) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: totals, error } = await (context.supabase as any).rpc(
      "get_all_access_poll_results",
      { p_period: data.period },
    );
    if (error) throw new Error("Poll results are not yet available");
    return totals ?? [];
  });

export const adminGetAllAccessInbox = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any)
      .from("all_access_questions")
      .select("*,all_access_replies(*),profiles(email,display_name,full_name)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("The All Access inbox could not be loaded");
    return data ?? [];
  });

export const adminSetAllAccessPoll = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        period: z.string().regex(/^\d{4}-\d{2}$/),
        phase: z.enum(["automatic", "open", "closed", "results"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any)
      .from("all_access_polls")
      .upsert(
        { period_key: data.period, phase: data.phase, updated_at: new Date().toISOString() },
        { onConflict: "period_key" },
      );
    if (error) throw new Error("Poll controls could not be saved");
    return { saved: true };
  });

export const adminSetRequestedRelease = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        beatId: z.string().uuid(),
        period: z.string().regex(/^\d{4}-\d{2}$/),
        enabled: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const query = data.enabled
      ? (supabaseAdmin as any)
          .from("all_access_requested_releases")
          .upsert({ beat_id: data.beatId, period_key: data.period }, { onConflict: "beat_id" })
      : (supabaseAdmin as any)
          .from("all_access_requested_releases")
          .delete()
          .eq("beat_id", data.beatId);
    const { error } = await query;
    if (error) throw new Error("The release badge could not be updated");
    return { saved: true };
  });

export const getAllAccessVoiceReply = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ replyId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    // RLS allows only the question owner or an admin to reach this point.
    const { data: reply, error } = await (context.supabase as any)
      .from("all_access_replies")
      .select("id,voice_path")
      .eq("id", data.replyId)
      .eq("kind", "voice")
      .maybeSingle();
    if (error || !reply?.voice_path) throw new Error("Voice reply not found");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error: signError } = await supabaseAdmin.storage
      .from("all-access-voice")
      .createSignedUrl(reply.voice_path, 60);
    if (signError || !signed?.signedUrl) throw new Error("Voice reply could not be loaded");
    return { url: signed.signedUrl, expiresInSeconds: 60 };
  });
