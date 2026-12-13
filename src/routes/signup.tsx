import { createFileRoute, Link } from "@tanstack/react-router";
import { KrazyLogo } from "@/components/krazy-logo";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Account access — MYBEATCATALOG" },
      { name: "description", content: "Log in to your MYBEATCATALOG account." },
      { property: "og:title", content: "Account access — MYBEATCATALOG" },
      { property: "og:description", content: "Log in to your MYBEATCATALOG account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignupClosed,
});

function SignupClosed() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 block text-center text-2xl font-black tracking-tight">
          <KrazyLogo className="text-2xl" />
        </Link>
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <h1 className="mt-2 text-2xl font-bold">Account access</h1>
          <p className="mt-3 text-muted-foreground">
            Public signup is closed. If you received a private account link, use that link to access
            your account.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-bold text-primary-foreground hover:opacity-90"
            >
              Back to beats
            </Link>
            <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
