import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AllAccessShell } from "@/components/all-access/all-access-shell";
import {
  MembershipAdminMembers,
  MembershipAdminQuestions,
  MembershipAdminSettings,
  MembershipAdminVoting,
  type MembershipAdminView,
} from "@/components/all-access/membership-demo-admin";
import { AllAccessDemoProvider } from "@/lib/all-access-demo";
import { listStoreBeats } from "@/lib/store.functions";
import { cn } from "@/lib/utils";

const TITLE = "All Access Isolated Demo Admin — MYBEATCATALOG";
const DESCRIPTION =
  "Separate browser-only demo controls for All Access members, questions, voting, and settings.";

export const Route = createFileRoute("/access/admin")({
  loader: () => listStoreBeats(),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AllAccessAdminPreview,
});

const views: { id: MembershipAdminView; label: string }[] = [
  { id: "members", label: "Members" },
  { id: "questions", label: "Questions" },
  { id: "voting", label: "Voting" },
  { id: "settings", label: "Settings" },
];

function AllAccessAdminPreview() {
  const { beats } = Route.useLoaderData();
  const [view, setView] = useState<MembershipAdminView>("members");
  return (
    <AllAccessDemoProvider>
      <AllAccessShell current="admin">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Memberships</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Members, questions, voting, and settings.
          </p>
          <nav
            aria-label="Demo membership views"
            className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-border bg-card p-2 sm:flex"
          >
            {views.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={view === item.id}
                onClick={() => setView(item.id)}
                className={cn(
                  "min-h-11 rounded-xl px-4 text-sm font-semibold",
                  view === item.id
                    ? "bg-gold text-gold-foreground"
                    : "text-muted-foreground hover:bg-secondary",
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-5">
            {view === "members" ? <MembershipAdminMembers /> : null}
            {view === "questions" ? <MembershipAdminQuestions /> : null}
            {view === "voting" ? <MembershipAdminVoting /> : null}
            {view === "settings" ? <MembershipAdminSettings beats={beats} /> : null}
          </div>
        </div>
      </AllAccessShell>
    </AllAccessDemoProvider>
  );
}
