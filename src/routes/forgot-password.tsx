import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { KrazyLogo } from "@/components/krazy-logo";
import { safeLoginReturn } from "@/lib/login-return";

export const Route = createFileRoute("/forgot-password")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: safeLoginReturn(s["redirect"]),
  }),
  head: () => ({
    meta: [
      { title: "Recover your account — MYBEATCATALOG" },
      { name: "description", content: "Return to your music and member account on MYBEATCATALOG." },
      { property: "og:title", content: "Recover your account — MYBEATCATALOG" },
      {
        property: "og:description",
        content: "Return to your music and member account on MYBEATCATALOG.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { redirect } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-[100dvh] py-6 bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center text-2xl font-black tracking-tight mb-8">
          <KrazyLogo className="text-2xl" />
        </Link>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
          <h1 className="text-2xl font-bold">Forgot password</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter your email and we'll send you a reset link.
          </p>
          {sent ? (
            <p className="mt-6 text-sm text-foreground">
              If that email belongs to a member account, a password reset link is on the way.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="recovery-email" className="text-sm font-medium">
                  Email
                </label>
                <input
                  id="recovery-email"
                  autoComplete="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background min-h-11 px-3 py-2 text-sm"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={loading}>
                {loading ? "Sending reset link..." : "Send reset link"}
              </Button>
            </form>
          )}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link
              to="/login"
              search={{ redirect }}
              className="inline-flex min-h-11 items-center text-foreground font-medium underline"
            >
              Back to login
            </Link>
          </p>
        </div>
        <Link
          to="/"
          className="mt-4 flex min-h-11 items-center justify-center rounded-xl border border-border text-sm font-semibold"
        >
          Back to beats
        </Link>
      </div>
    </div>
  );
}
