import { createFileRoute, Link, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/memberships")({
  component: MembershipsAdminLayout,
});

const links = [
  { to: "/admin/memberships", label: "Members", exact: true },
  { to: "/admin/memberships/questions", label: "Questions", exact: false },
  { to: "/admin/memberships/voting", label: "Voting", exact: false },
  { to: "/admin/memberships/settings", label: "Settings", exact: false },
] as const;

function MembershipsAdminLayout() {
  return (
    <div className="mx-auto max-w-7xl pb-12">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">All Access</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight">Memberships</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Manage verified members, private questions, voting, eligibility, and activation.
      </p>
      <nav
        aria-label="Membership admin views"
        className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-border bg-card p-2 sm:flex"
      >
        {links.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.exact ?? false }}
            activeProps={{ className: "bg-gold text-gold-foreground" }}
            inactiveProps={{ className: "text-muted-foreground hover:bg-secondary" }}
            className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-5">
        <Outlet />
      </div>
    </div>
  );
}
