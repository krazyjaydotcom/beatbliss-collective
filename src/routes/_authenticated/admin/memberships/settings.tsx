import { createFileRoute } from "@tanstack/react-router";
import { MembershipAdminSettings } from "@/components/all-access/membership-admin";
import { listStoreBeats } from "@/lib/store.functions";

export const Route = createFileRoute("/_authenticated/admin/memberships/settings")({
  loader: () => listStoreBeats(),
  head: () => ({
    meta: [
      { title: "Membership Settings — MYBEATCATALOG Admin" },
      {
        name: "description",
        content: "Manage isolated All Access demo release badges and local preview settings.",
      },
      { property: "og:title", content: "Membership Settings — MYBEATCATALOG Admin" },
      {
        property: "og:description",
        content: "Manage isolated All Access demo release badges and local preview settings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MembershipSettingsRoute,
});

function MembershipSettingsRoute() {
  const { beats } = Route.useLoaderData();
  return <MembershipAdminSettings beats={beats} />;
}
