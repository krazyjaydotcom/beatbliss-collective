/* eslint-disable @typescript-eslint/no-explicit-any -- nested member/admin DTOs are mapped at the server boundary. */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { easternMonthKey, isSafeMusicLink } from "@/lib/all-access";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !isAdmin) throw new Error("Forbidden");
}

export const getMyAllAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase as any;
    const [profile, membership, claims, questions, ballots, notifications, payments] =
      await Promise.all([
        sb
          .from("profiles")
          .select("email,display_name,full_name")
          .eq("id", context.userId)
          .maybeSingle(),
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
        sb
          .from("all_access_payments")
          .select("*")
          .eq("user_id", context.userId)
          .order("paid_at", { ascending: false })
          .limit(24),
      ]);
    for (const result of [
      profile,
      membership,
      claims,
      questions,
      ballots,
      notifications,
      payments,
    ]) {
      if (result.error) throw new Error("All Access data could not be loaded");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const period = easternMonthKey(new Date());
    const [requested, poll, exclusions] = await Promise.all([
      supabaseAdmin
        .from("all_access_requested_releases")
        .select("beat_id,period_key")
        .eq("period_key", period)
        .limit(500),
      supabaseAdmin
        .from("all_access_polls")
        .select("period_key,phase")
        .eq("period_key", period)
        .maybeSingle(),
      supabaseAdmin.from("all_access_beat_exclusions").select("beat_id").limit(500),
    ]);
    return {
      profile: profile.data,
      membership: membership.data,
      claims: claims.data ?? [],
      questions: questions.data ?? [],
      ballots: ballots.data ?? [],
      notifications: notifications.data ?? [],
      payments: payments.data ?? [],
      requestedBeatIds: (requested.data ?? []).map((item) => item.beat_id),
      excludedBeatIds: (exclusions.data ?? []).map((item) => item.beat_id),
      pollOverride: poll.data?.phase ?? "automatic",
      serverNow: new Date().toISOString(),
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
    const { data: question, error } = await (context.supabase as any)
      .from("all_access_questions")
      .insert({
        user_id: context.userId,
        period_key: easternMonthKey(new Date()),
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
      {
        p_styles: data.styles,
        p_suggestion: data.suggestion,
      },
    );
    if (error) throw new Error(error.message);
    return ballot;
  });

export const claimAllAccessBeat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ beatId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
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
    const downloadPageUrl = license.short_code
      ? `https://mybeatcatalog.com/d/${license.short_code}`
      : `https://mybeatcatalog.com/download/${license.download_token}`;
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
      downloadPageUrl,
    });
    return { ...license, downloadPageUrl };
  });

export const getAllAccessVoiceReply = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ replyId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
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
    await assertAdmin(context);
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
    const { error: notifyError } = await (supabaseAdmin as any)
      .from("all_access_notifications")
      .insert({
        user_id: question.user_id,
        body: "KRAZYJAY replied to your private All Access question.",
      });
    if (notifyError) throw new Error("Reply saved, but the member alert could not be created");
    return reply;
  });

export const restoreAllAccessQuestionCredit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ questionId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any)
      .from("all_access_questions")
      .update({ credit_used: false })
      .eq("id", data.questionId);
    if (error) throw new Error("Question credit could not be restored");
    return { restored: true };
  });

export const adminGetAllAccessMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [memberships, claims, questions, ballots] = await Promise.all([
      (supabaseAdmin as any)
        .from("all_access_memberships")
        .select("*,profiles(email,display_name,full_name)")
        .order("updated_at", { ascending: false })
        .limit(500),
      (supabaseAdmin as any).from("all_access_claims").select("user_id").limit(5000),
      (supabaseAdmin as any).from("all_access_questions").select("user_id").limit(5000),
      (supabaseAdmin as any).from("all_access_ballots").select("user_id").limit(5000),
    ]);
    for (const result of [memberships, claims, questions, ballots])
      if (result.error) throw new Error("Membership records could not be loaded");
    const count = (rows: { user_id: string }[], userId: string) =>
      rows.filter((row) => row.user_id === userId).length;
    return (memberships.data ?? []).map((member: any) => ({
      ...member,
      claimCount: count(claims.data ?? [], member.user_id),
      questionCount: count(questions.data ?? [], member.user_id),
      ballotCount: count(ballots.data ?? [], member.user_id),
    }));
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
    await assertAdmin(context);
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

export const adminGetAllAccessInbox = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any)
      .from("all_access_questions")
      .select("*,all_access_replies(*),profiles(email,display_name,full_name)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("The All Access inbox could not be loaded");
    return data ?? [];
  });

export const adminGetAllAccessBallots = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [ballots, poll] = await Promise.all([
      (supabaseAdmin as any)
        .from("all_access_ballots")
        .select("*,profiles(email,display_name,full_name)")
        .order("created_at", { ascending: false })
        .limit(500),
      (supabaseAdmin as any)
        .from("all_access_polls")
        .select("*")
        .eq("period_key", easternMonthKey(new Date()))
        .maybeSingle(),
    ]);
    if (ballots.error || poll.error) throw new Error("Voting records could not be loaded");
    return { ballots: ballots.data ?? [], phase: poll.data?.phase ?? "automatic" };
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
    await assertAdmin(context);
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

export const adminGetAllAccessLibraryControls = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [requested, excluded] = await Promise.all([
      (supabaseAdmin as any)
        .from("all_access_requested_releases")
        .select("beat_id,period_key")
        .order("created_at", { ascending: false })
        .limit(500),
      (supabaseAdmin as any)
        .from("all_access_beat_exclusions")
        .select("beat_id,reason")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    if (requested.error || excluded.error) throw new Error("Library controls could not be loaded");
    return { requested: requested.data ?? [], excluded: excluded.data ?? [] };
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
    await assertAdmin(context);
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

export const adminSetAllAccessBeatExclusion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        beatId: z.string().uuid(),
        excluded: z.boolean(),
        reason: z.string().trim().max(500),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const query = data.excluded
      ? (supabaseAdmin as any)
          .from("all_access_beat_exclusions")
          .upsert({ beat_id: data.beatId, reason: data.reason || null }, { onConflict: "beat_id" })
      : (supabaseAdmin as any)
          .from("all_access_beat_exclusions")
          .delete()
          .eq("beat_id", data.beatId);
    const { error } = await query;
    if (error) throw new Error("Beat eligibility could not be updated");
    return { saved: true };
  });
