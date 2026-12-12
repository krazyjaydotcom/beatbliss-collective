import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  anniversaryIso,
  easternMonthKey,
  getAccessPlan,
  hasAllAccessBenefits,
  isSafeMusicLink,
  monthlyQuestionAvailable,
  pollSchedule,
  validateBallot,
  type AccessMembershipStatus,
  type AccessPlanId,
  type PollPhase,
} from "@/lib/all-access";

const DEMO_STORAGE_KEY = "mbc.krazyjay-all-access.demo.v1";
const DEMO_MEMBER_ID = "demo-member";

export type DemoReply = {
  id: string;
  kind: "written" | "voice";
  body: string;
  audioDataUrl?: string;
  durationSeconds?: number;
  createdAt: string;
};

export type DemoQuestion = {
  id: string;
  period: string;
  category: string;
  body: string;
  musicLink: string;
  createdAt: string;
  creditRestored: boolean;
  replies: DemoReply[];
};

export type DemoClaim = {
  id: string;
  beatId: string;
  beatTitle: string;
  claimedAt: string;
  agreementCode: string;
  licenseLabel: "Unlimited License (WAV+MP3)";
  amountCents: 0;
};

export type DemoBallot = {
  id: string;
  period: string;
  releaseMonth: string;
  styles: string[];
  suggestion: string;
  createdAt: string;
};

export type DemoNotification = {
  id: string;
  body: string;
  createdAt: string;
};

export type DemoEmailPreview = {
  id: string;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
};

type DemoMember = {
  id: string;
  name: string;
  email: string;
  status: AccessMembershipStatus;
  eligible: boolean;
  planId: AccessPlanId;
  startedAt: string | null;
  renewalAt: string | null;
  autoRenew: boolean;
};

type DemoState = {
  member: DemoMember;
  questions: DemoQuestion[];
  claims: DemoClaim[];
  ballots: DemoBallot[];
  notifications: DemoNotification[];
  emailPreviews: DemoEmailPreview[];
  pollOverride: "automatic" | PollPhase;
  requestedBeatIds: string[];
};

export type DemoActionResult = { ok: boolean; message: string; id?: string };

type AllAccessDemoValue = {
  state: DemoState;
  hydrated: boolean;
  demoNow: Date | null;
  activeBenefits: boolean;
  pollPhase: PollPhase;
  completeDemoCheckout: (input: { planId: AccessPlanId; name: string; email: string }) => void;
  setDemoStatus: (status: AccessMembershipStatus) => void;
  setDemoEligible: (eligible: boolean) => void;
  cancelDemoRenewal: () => void;
  claimDemoBeat: (beat: { id: string; title: string }) => DemoActionResult;
  askDemoQuestion: (input: {
    category: string;
    body: string;
    musicLink: string;
  }) => DemoActionResult;
  replyToDemoQuestion: (
    questionId: string,
    reply: {
      kind: "written" | "voice";
      body: string;
      audioDataUrl?: string;
      durationSeconds?: number;
    },
  ) => DemoActionResult;
  restoreDemoQuestionCredit: (questionId: string) => void;
  submitDemoBallot: (styles: string[], suggestion: string) => DemoActionResult;
  setDemoPollOverride: (phase: DemoState["pollOverride"]) => void;
  toggleRequestedBeat: (beatId: string) => void;
  resetDemo: () => void;
};

const AllAccessDemoContext = createContext<AllAccessDemoValue | null>(null);

function initialDemoState(): DemoState {
  return {
    member: {
      id: DEMO_MEMBER_ID,
      name: "Demo Artist",
      email: "demo.artist@example.test",
      status: "none",
      eligible: true,
      planId: "locked",
      startedAt: null,
      renewalAt: null,
      autoRenew: false,
    },
    questions: [],
    claims: [],
    ballots: [],
    notifications: [],
    emailPreviews: [],
    pollOverride: "automatic",
    requestedBeatIds: [],
  };
}

function demoId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${random}`;
}

function sanitizeState(value: unknown): DemoState {
  if (!value || typeof value !== "object") return initialDemoState();
  const candidate = value as Partial<DemoState>;
  const initial = initialDemoState();
  return {
    member: { ...initial.member, ...(candidate.member ?? {}) },
    questions: Array.isArray(candidate.questions) ? candidate.questions : [],
    claims: Array.isArray(candidate.claims) ? candidate.claims : [],
    ballots: Array.isArray(candidate.ballots) ? candidate.ballots : [],
    notifications: Array.isArray(candidate.notifications) ? candidate.notifications : [],
    emailPreviews: Array.isArray(candidate.emailPreviews) ? candidate.emailPreviews : [],
    pollOverride: candidate.pollOverride ?? "automatic",
    requestedBeatIds: Array.isArray(candidate.requestedBeatIds) ? candidate.requestedBeatIds : [],
  };
}

export function AllAccessDemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(initialDemoState);
  const [hydrated, setHydrated] = useState(false);
  const [demoNow, setDemoNow] = useState<Date | null>(null);

  useEffect(() => {
    setDemoNow(new Date());
    const timer = window.setInterval(() => setDemoNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (saved) setState(sanitizeState(JSON.parse(saved)));
    } catch {
      // A blocked or malformed local store simply starts a fresh demo.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The interactive demo still works for this page view without storage.
    }
  }, [state, hydrated]);

  const value = useMemo<AllAccessDemoValue>(() => {
    const activeBenefits = hasAllAccessBenefits(state.member.status, state.member.eligible);
    const automaticPoll = pollSchedule(demoNow ?? new Date(0));
    const pollPhase = state.pollOverride === "automatic" ? automaticPoll.phase : state.pollOverride;
    const notify = (body: string): DemoNotification => ({
      id: demoId("alert"),
      body,
      createdAt: new Date().toISOString(),
    });

    return {
      state,
      hydrated,
      demoNow,
      activeBenefits,
      pollPhase,
      completeDemoCheckout: ({ planId, name, email }) => {
        const startedAt = new Date().toISOString();
        setState((current) => ({
          ...current,
          member: {
            ...current.member,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            status: "active",
            eligible: true,
            planId,
            startedAt,
            renewalAt: anniversaryIso(startedAt),
            autoRenew: true,
          },
          notifications: [
            notify(
              `Demo ${getAccessPlan(planId).name} checkout completed. No charge or real entitlement was created.`,
            ),
            ...current.notifications,
          ],
        }));
      },
      setDemoStatus: (status) => {
        setState((current) => ({
          ...current,
          member: {
            ...current.member,
            status,
            autoRenew: status === "active" ? current.member.autoRenew : false,
          },
          notifications:
            status === "none"
              ? current.notifications
              : [
                  notify(
                    `Preview status changed to ${status}. Your demo claim history remains saved.`,
                  ),
                  ...current.notifications,
                ],
        }));
      },
      setDemoEligible: (eligible) => {
        setState((current) => ({ ...current, member: { ...current.member, eligible } }));
      },
      cancelDemoRenewal: () => {
        setState((current) => ({
          ...current,
          member: { ...current.member, autoRenew: false },
          notifications: [
            notify("Demo renewal cancelled. Benefits remain active until the displayed term end."),
            ...current.notifications,
          ],
        }));
      },
      claimDemoBeat: (beat) => {
        if (!activeBenefits) {
          return { ok: false, message: "Activate an eligible demo membership before claiming." };
        }
        const existing = state.claims.find((claim) => claim.beatId === beat.id);
        if (existing)
          return {
            ok: false,
            message: "This beat is already in your demo library.",
            id: existing.id,
          };
        const id = demoId("claim");
        const claim: DemoClaim = {
          id,
          beatId: beat.id,
          beatTitle: beat.title,
          claimedAt: new Date().toISOString(),
          agreementCode: `DEMO-${id.slice(-12).toUpperCase()}`,
          licenseLabel: "Unlimited License (WAV+MP3)",
          amountCents: 0,
        };
        setState((current) => ({
          ...current,
          claims: [claim, ...current.claims],
          notifications: [
            notify(
              `${beat.title} was added to your demo library. No real license or files were issued.`,
            ),
            ...current.notifications,
          ],
        }));
        return {
          ok: true,
          message: "Added to your demo library. No real license or files were issued.",
          id,
        };
      },
      askDemoQuestion: ({ category, body, musicLink }) => {
        if (!activeBenefits)
          return {
            ok: false,
            message: "Your demo membership is not currently eligible to ask a question.",
          };
        if (body.trim().length < 12)
          return { ok: false, message: "Add a little more detail (at least 12 characters)." };
        if (body.trim().length > 2000)
          return { ok: false, message: "Keep your question under 2,000 characters." };
        if (!isSafeMusicLink(musicLink))
          return { ok: false, message: "Use a complete http:// or https:// music link." };
        const period = easternMonthKey(new Date());
        const usedPeriods = state.questions
          .filter((question) => !question.creditRestored)
          .map((question) => question.period);
        if (!monthlyQuestionAvailable(usedPeriods, new Date())) {
          return {
            ok: false,
            message: "This month's question has been used. Credits do not roll over.",
          };
        }
        const id = demoId("question");
        const question: DemoQuestion = {
          id,
          period,
          category,
          body: body.trim(),
          musicLink: musicLink.trim(),
          createdAt: new Date().toISOString(),
          creditRestored: false,
          replies: [],
        };
        setState((current) => ({ ...current, questions: [question, ...current.questions] }));
        return { ok: true, message: "Question added to the private demo inbox.", id };
      },
      replyToDemoQuestion: (questionId, reply) => {
        const question = state.questions.find((item) => item.id === questionId);
        if (!question) return { ok: false, message: "Demo question not found." };
        if (reply.kind === "written" && !reply.body.trim())
          return { ok: false, message: "Write a reply first." };
        if (reply.kind === "voice" && !reply.audioDataUrl)
          return { ok: false, message: "Record a voice reply first." };
        const createdAt = new Date().toISOString();
        const savedReply: DemoReply = { ...reply, id: demoId("reply"), createdAt };
        const preview: DemoEmailPreview = {
          id: demoId("email-preview"),
          to: state.member.email,
          subject: `KRAZYJAY replied to your ${question.category} question`,
          body:
            reply.kind === "written"
              ? reply.body.trim()
              : `You have a ${reply.durationSeconds ?? 0}-second voice reply in the Members Hub. This is an email preview only.`,
          createdAt,
        };
        setState((current) => ({
          ...current,
          questions: current.questions.map((item) =>
            item.id === questionId ? { ...item, replies: [...item.replies, savedReply] } : item,
          ),
          notifications: [
            notify("KRAZYJAY replied to your private demo question."),
            ...current.notifications,
          ],
          emailPreviews: [preview, ...current.emailPreviews],
        }));
        return {
          ok: true,
          message:
            "Reply saved to the demo. An in-app alert and email preview were created; nothing was emailed.",
        };
      },
      restoreDemoQuestionCredit: (questionId) => {
        setState((current) => ({
          ...current,
          questions: current.questions.map((question) =>
            question.id === questionId ? { ...question, creditRestored: true } : question,
          ),
        }));
      },
      submitDemoBallot: (styles, suggestion) => {
        if (!activeBenefits)
          return { ok: false, message: "Your demo membership is not currently eligible to vote." };
        if (pollPhase !== "open")
          return {
            ok: false,
            message:
              pollPhase === "closed"
                ? "Voting is closed. Results arrive on the 26th."
                : "This ballot is already in results view.",
          };
        const validation = validateBallot(styles);
        if (validation) return { ok: false, message: validation };
        if (suggestion.trim().length > 280)
          return { ok: false, message: "Keep the suggestion under 280 characters." };
        const schedule = pollSchedule(new Date());
        if (state.ballots.some((ballot) => ballot.period === schedule.ballotPeriod)) {
          return {
            ok: false,
            message: "Your one demo ballot for this month has already been submitted.",
          };
        }
        const id = demoId("ballot");
        const ballot: DemoBallot = {
          id,
          period: schedule.ballotPeriod,
          releaseMonth: schedule.releaseMonth,
          styles,
          suggestion: suggestion.trim(),
          createdAt: new Date().toISOString(),
        };
        setState((current) => ({ ...current, ballots: [ballot, ...current.ballots] }));
        return { ok: true, message: "Your one demo ballot is recorded.", id };
      },
      setDemoPollOverride: (pollOverride) => setState((current) => ({ ...current, pollOverride })),
      toggleRequestedBeat: (beatId) =>
        setState((current) => ({
          ...current,
          requestedBeatIds: current.requestedBeatIds.includes(beatId)
            ? current.requestedBeatIds.filter((id) => id !== beatId)
            : [...current.requestedBeatIds, beatId],
        })),
      resetDemo: () => setState(initialDemoState()),
    };
  }, [state, hydrated, demoNow]);

  return <AllAccessDemoContext.Provider value={value}>{children}</AllAccessDemoContext.Provider>;
}

export function useAllAccessDemo() {
  const context = useContext(AllAccessDemoContext);
  if (!context) throw new Error("useAllAccessDemo must be used within AllAccessDemoProvider");
  return context;
}
