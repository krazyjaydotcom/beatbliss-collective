import { createFileRoute } from "@tanstack/react-router";
import { MembershipAdminQuestions } from "@/components/all-access/membership-admin";

export const Route = createFileRoute("/_authenticated/admin/memberships/questions")({
  head: () => ({
    meta: [
      { title: "Membership Questions — MYBEATCATALOG Admin" },
      {
        name: "description",
        content: "Reply privately to All Access member questions and manage monthly credits.",
      },
      { property: "og:title", content: "Membership Questions — MYBEATCATALOG Admin" },
      {
        property: "og:description",
        content: "Reply privately to All Access member questions and manage monthly credits.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MembershipAdminQuestions,
});
