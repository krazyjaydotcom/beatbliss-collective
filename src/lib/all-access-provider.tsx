/* eslint-disable @typescript-eslint/no-explicit-any -- server DTOs are converted into browser-safe member types below. */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import {
  getMyAllAccess,
  askAllAccessQuestion,
  submitAllAccessBallot,
  claimAllAccessBeat,
  getAllAccessPollResults,
  getAllAccessVoiceReply,
} from "@/lib/all-access.functions";
import { cancelAllAccessRenewal } from "@/lib/all-access-payments.functions";
import {
  hasAllAccessBenefits,
  pollSchedule,
  type AccessBillingKind,
  type AccessMembershipStatus,
  type AccessPlanId,
  type PollPhase,
} from "@/lib/all-access";

export type MemberReply = {
  id: string;
  kind: "written" | "voice";
  body: string;
  voicePath: string | null;
  durationSeconds: number | null;
  createdAt: string;
};
export type MemberQuestion = {
  id: string;
  period: string;
  category: string;
  body: string;
  musicLink: string;
  createdAt: string;
  creditRestored: boolean;
  replies: MemberReply[];
};
export type MemberClaim = {
  id: string;
  beatId: string;
  beatTitle: string;
  claimedAt: string;
  agreementCode: string;
  licenseLabel: string;
  amountCents: number;
  downloadUrl: string | null;
};
export type MemberBallot = {
  id: string;
  period: string;
  styles: string[];
  suggestion: string;
  createdAt: string;
};
export type MemberNotification = { id: string; body: string; createdAt: string };
export type MemberPayment = {
  id: string;
  amountCents: number;
  paidAt: string;
  kind: AccessBillingKind;
};

type MemberState = {
  member: {
    id: string;
    name: string;
    email: string;
    status: AccessMembershipStatus;
    eligible: boolean;
    planId: AccessPlanId;
    paymentKind: AccessBillingKind;
    startedAt: string | null;
    renewalAt: string | null;
    autoRenew: boolean;
  };
  claims: MemberClaim[];
  questions: MemberQuestion[];
  ballots: MemberBallot[];
  notifications: MemberNotification[];
  payments: MemberPayment[];
  requestedBeatIds: string[];
  excludedBeatIds: string[];
};

export type MemberActionResult = { ok: boolean; message: string; id?: string };

type AllAccessValue = {
  state: MemberState;
  hydrated: boolean;
  now: Date | null;
  activeBenefits: boolean;
  pollPhase: PollPhase;
  pollResults: { style: string; votes: number }[];
  error: string | null;
  refresh: () => Promise<void>;
  claimBeat: (beat: { id: string; title: string }) => Promise<MemberActionResult>;
  askQuestion: (input: {
    category: string;
    body: string;
    musicLink: string;
  }) => Promise<MemberActionResult>;
  submitBallot: (styles: string[], suggestion: string) => Promise<MemberActionResult>;
  cancelRenewal: (environment: "sandbox" | "live") => Promise<MemberActionResult>;
  loadVoiceReply: (replyId: string) => Promise<string>;
};

const AllAccessContext = createContext<AllAccessValue | null>(null);

export function useAllAccess() {
  const context = useContext(AllAccessContext);
  if (!context) throw new Error("useAllAccess must be used within AllAccessProvider");
  return context;
}

function emptyState(email = "", name = "Member"): MemberState {
  return {
    member: {
      id: "",
      name,
      email,
      status: "none",
      eligible: false,
      planId: "locked",
      paymentKind: "card_subscription",
      startedAt: null,
      renewalAt: null,
      autoRenew: false,
    },
    claims: [],
    questions: [],
    ballots: [],
    notifications: [],
    payments: [],
    requestedBeatIds: [],
    excludedBeatIds: [],
  };
}

export function AllAccessProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const getData = useServerFn(getMyAllAccess);
  const ask = useServerFn(askAllAccessQuestion);
  const vote = useServerFn(submitAllAccessBallot);
  const claim = useServerFn(claimAllAccessBeat);
  const cancel = useServerFn(cancelAllAccessRenewal);
  const resultsFn = useServerFn(getAllAccessPollResults);
  const voiceFn = useServerFn(getAllAccessVoiceReply);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const query = useQuery({
    queryKey: ["all-access", "me", user?.id],
    enabled: Boolean(user),
    queryFn: () => getData(),
    retry: 1,
  });
  const data = query.data as any;
  const schedule = pollSchedule(now ?? new Date(0));
  const pollPhase: PollPhase =
    data?.pollOverride && data.pollOverride !== "automatic" ? data.pollOverride : schedule.phase;
  const resultsQuery = useQuery({
    queryKey: ["all-access", "poll-results", user?.id, schedule.ballotPeriod],
    enabled: Boolean(user && data && pollPhase === "results"),
    queryFn: async () => {
      const rows = await resultsFn({ data: { period: schedule.ballotPeriod } });
      return rows.map((row: any) => ({ style: row.style, votes: Number(row.votes) }));
    },
  });

  const state = useMemo<MemberState>(() => {
    const email = user?.email ?? "";
    const metadata = (user?.user_metadata ?? {}) as Record<string, unknown>;
    const fallbackName =
      typeof metadata.display_name === "string" ? metadata.display_name : "Member";
    if (!data) return emptyState(email, fallbackName);
    const membership = data.membership;
    const periodEnd = membership?.current_period_end ?? null;
    const expired =
      membership?.status === "active" && periodEnd && new Date(periodEnd).getTime() <= Date.now();
    return {
      member: {
        id: user?.id ?? "",
        name: data.profile?.display_name || data.profile?.full_name || fallbackName,
        email: data.profile?.email || email,
        status: expired ? "expired" : (membership?.status ?? "none"),
        eligible: membership?.benefits_eligible ?? false,
        planId: membership?.plan_id ?? "locked",
        paymentKind: membership?.payment_kind ?? "card_subscription",
        startedAt: membership?.current_period_start ?? null,
        renewalAt: periodEnd,
        autoRenew:
          membership?.payment_kind === "card_subscription" && !membership.cancel_at_period_end,
      },
      claims: (data.claims ?? []).map((item: any) => {
        const license = Array.isArray(item.purchase_licenses)
          ? item.purchase_licenses[0]
          : item.purchase_licenses;
        return {
          id: item.id,
          beatId: item.beat_id,
          beatTitle: license?.beat_title ?? "Beat",
          claimedAt: item.claimed_at,
          agreementCode: license?.agreement_code ?? "Unavailable",
          licenseLabel: license?.license_label ?? "Unlimited License (WAV + MP3)",
          amountCents: license?.amount_cents ?? 0,
          downloadUrl: license?.short_code
            ? `/d/${license.short_code}`
            : license?.download_token
              ? `/download/${license.download_token}`
              : null,
        };
      }),
      questions: (data.questions ?? []).map((item: any) => ({
        id: item.id,
        period: item.period_key,
        category: item.category,
        body: item.body,
        musicLink: item.music_link ?? "",
        createdAt: item.created_at,
        creditRestored: !item.credit_used,
        replies: (item.all_access_replies ?? []).map((reply: any) => ({
          id: reply.id,
          kind: reply.kind,
          body: reply.body,
          voicePath: reply.voice_path,
          durationSeconds: reply.duration_seconds,
          createdAt: reply.created_at,
        })),
      })),
      ballots: (data.ballots ?? []).map((item: any) => ({
        id: item.id,
        period: item.period_key,
        styles: item.styles,
        suggestion: item.suggestion,
        createdAt: item.created_at,
      })),
      notifications: (data.notifications ?? []).map((item: any) => ({
        id: item.id,
        body: item.body,
        createdAt: item.created_at,
      })),
      payments: (data.payments ?? []).map((item: any) => ({
        id: item.id,
        amountCents: item.amount_paid_cents,
        paidAt: item.paid_at,
        kind: item.payment_kind,
      })),
      requestedBeatIds: data.requestedBeatIds ?? [],
      excludedBeatIds: data.excludedBeatIds ?? [],
    };
  }, [data, user]);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["all-access", "me", user?.id] });
    await query.refetch();
  };
  const activeBenefits = hasAllAccessBenefits(
    state.member.status,
    state.member.eligible,
    state.member.renewalAt,
    now ?? new Date(),
  );

  const value: AllAccessValue = {
    state,
    hydrated: !authLoading && (!user || !query.isLoading),
    now,
    activeBenefits,
    pollPhase,
    pollResults: resultsQuery.data ?? [],
    error: query.error instanceof Error ? query.error.message : null,
    refresh,
    claimBeat: async (beat) => {
      try {
        const license = await claim({ data: { beatId: beat.id } });
        await refresh();
        return {
          ok: true,
          message: `${beat.title} is in My Downloads with its Unlimited license.`,
          id: license.id,
        };
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : "This beat could not be claimed.",
        };
      }
    },
    askQuestion: async (input) => {
      try {
        const question = await ask({ data: input });
        await refresh();
        return { ok: true, message: "Your private question was sent to Jay.", id: question.id };
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : "Your question could not be sent.",
        };
      }
    },
    submitBallot: async (styles, suggestion) => {
      try {
        const ballot = await vote({ data: { styles: styles as any, suggestion } });
        await refresh();
        return { ok: true, message: "Your ballot for next month was recorded.", id: ballot.id };
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : "Your ballot could not be submitted.",
        };
      }
    },
    cancelRenewal: async (environment) => {
      try {
        const result = await cancel({ data: { environment } });
        await refresh();
        return {
          ok: true,
          message: `Auto-renewal is off. Benefits continue through ${result.accessThrough ? new Date(result.accessThrough).toLocaleDateString() : "the paid term"}.`,
        };
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : "Renewal could not be cancelled.",
        };
      }
    },
    loadVoiceReply: async (replyId) => {
      const result = await voiceFn({ data: { replyId } });
      return result.url;
    },
  };

  return <AllAccessContext.Provider value={value}>{children}</AllAccessContext.Provider>;
}
