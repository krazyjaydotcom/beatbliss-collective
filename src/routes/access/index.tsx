import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { AllAccessShell } from "@/components/all-access/all-access-shell";

export const Route = createFileRoute("/access/")({
  validateSearch: (search: Record<string, unknown>): { checkout?: string } => ({
    checkout: typeof search["checkout"] === "string" ? search["checkout"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Account — MYBEATCATALOG" },
      { name: "description", content: "Return to your MYBEATCATALOG account." },
      { property: "og:title", content: "Account — MYBEATCATALOG" },
      { property: "og:description", content: "Return to your MYBEATCATALOG account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AccountReturn,
});
function AccountReturn() {
  const { checkout } = Route.useSearch();
  if (checkout !== "complete") return <Navigate to="/" replace />;
  return (
    <AllAccessShell current="access">
      <section className="mx-auto max-w-lg p-6">
        <h1 className="text-2xl font-bold">Checkout returned</h1>
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Access updates only after payment is verified. New buyers receive a private account link
          after confirmation.
        </p>
        <Link
          to="/members"
          className="mt-5 flex min-h-11 items-center justify-center rounded-xl border border-border"
        >
          Open your account
        </Link>
        <Link to="/" className="mt-3 flex min-h-11 items-center justify-center underline">
          Back to beats
        </Link>
      </section>
    </AllAccessShell>
  );
}
