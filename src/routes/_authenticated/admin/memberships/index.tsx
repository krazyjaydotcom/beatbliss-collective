import { createFileRoute } from "@tanstack/react-router";
import { MembershipAdminMembers } from "@/components/all-access/membership-admin";

export const Route = createFileRoute("/_authenticated/admin/memberships/")({
  head: () => ({
    meta: [
      { title: "Membership Members — MYBEATCATALOG Admin" },
      { name: "description", content: "Review the isolated All Access demo member and activity." },
      { property: "og:title", content: "Membership Members — MYBEATCATALOG Admin" },
      {
        property: "og:description",
        content: "Review the isolated All Access demo member and activity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MembershipAdminMembers,
});
