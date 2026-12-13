import { createFileRoute } from "@tanstack/react-router";
import { MembershipAdminVoting } from "@/components/all-access/membership-admin";

export const Route = createFileRoute("/_authenticated/admin/memberships/voting")({
  head: () => ({
    meta: [
      { title: "Membership Voting — MYBEATCATALOG Admin" },
      { name: "description", content: "Review isolated All Access demo ballots and poll totals." },
      { property: "og:title", content: "Membership Voting — MYBEATCATALOG Admin" },
      {
        property: "og:description",
        content: "Review isolated All Access demo ballots and poll totals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MembershipAdminVoting,
});
