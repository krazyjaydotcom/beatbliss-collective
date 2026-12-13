import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Headphones, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AllAccessShell } from "@/components/all-access/all-access-shell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  claimAllAccessAccount,
  linkAllAccessPurchase,
  validateAllAccessClaim,
} from "@/lib/all-access-claim.functions";

const TITLE = "Claim your All Access account — MYBEATCATALOG";

export const Route = createFileRoute("/access/claim/$token")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: "Claim a verified KRAZYJAY All Access purchase." },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: "Claim a verified KRAZYJAY All Access purchase." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ClaimAllAccessPage,
});

function ClaimAllAccessPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const validate = useServerFn(validateAllAccessClaim);
  const createAccount = useServerFn(claimAllAccessAccount);
  const linkPurchase = useServerFn(linkAllAccessPurchase);
  const [details, setDetails] = useState<{
    valid: boolean;
    email?: string;
    alreadyClaimed?: boolean;
  } | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void validate({ data: { token } })
      .then(setDetails)
      .catch(() => setDetails({ valid: false }));
  }, [token, validate]);

  const finish = async () => {
    await navigate({ to: "/members" });
  };
  const linkExisting = async () => {
    setBusy(true);
    try {
      await linkPurchase({ data: { token } });
      toast.success("Your All Access purchase is linked.");
      await finish();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Purchase could not be linked");
    } finally {
      setBusy(false);
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await createAccount({ data: { token, password, name } });
      const { error } = await supabase.auth.signInWithPassword({ email: result.email, password });
      if (error) throw error;
      await finish();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Account could not be created");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AllAccessShell current="access">
      <div className="mx-auto flex min-h-full max-w-lg items-center px-4 py-10">
        <section className="w-full rounded-2xl border border-primary/25 bg-card p-6 sm:p-8">
          <Headphones className="h-8 w-8 text-primary" />
          <h1 className="mt-4 text-2xl font-black">Claim All Access</h1>
          {!details || authLoading ? (
            <div className="py-10 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
              <p className="mt-3 text-sm text-muted-foreground">Validating your paid claim link…</p>
            </div>
          ) : !details.valid ? (
            <div className="mt-4">
              <p className="text-sm leading-6 text-muted-foreground">
                This claim link is invalid. Contact support with your Stripe receipt so your
                purchase can be located safely.
              </p>
              <Link
                to="/access"
                className="mt-5 inline-flex text-sm font-semibold text-primary underline"
              >
                Back to All Access
              </Link>
            </div>
          ) : details.alreadyClaimed && !user ? (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">
                This purchase was already claimed. Log in with the purchased email to open My
                Access.
              </p>
              <Link
                to="/login"
                search={{ redirect: `/access/claim/${token}` }}
                className="mt-5 inline-flex h-11 items-center rounded-xl bg-action px-5 text-sm font-bold text-primary-foreground"
              >
                Log in
              </Link>
            </div>
          ) : user ? (
            <div className="mt-4">
              <p className="text-sm leading-6 text-muted-foreground">
                Link this purchase to <strong>{user.email}</strong>? The account email must match{" "}
                {details.email}.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={linkExisting}
                className="mt-5 h-11 w-full rounded-xl bg-action text-sm font-bold text-primary-foreground disabled:opacity-45"
              >
                {busy ? "Linking purchase…" : "Link my purchase"}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <p className="text-sm leading-6 text-muted-foreground">
                Create the password for your paid account: <strong>{details.email}</strong>
              </p>
              <label className="block text-xs font-semibold">
                Artist or member name
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold">
                Password
                <input
                  required
                  type="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                />
                <span className="mt-1 block font-normal text-muted-foreground">
                  At least 8 characters.
                </span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="h-11 w-full rounded-xl bg-action text-sm font-bold text-primary-foreground disabled:opacity-45"
              >
                {busy ? "Creating your account…" : "Create account & open My Access"}
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Already registered?{" "}
                <Link
                  to="/login"
                  search={{ redirect: `/access/claim/${token}` }}
                  className="text-primary underline"
                >
                  Log in first
                </Link>
              </p>
            </form>
          )}
        </section>
      </div>
    </AllAccessShell>
  );
}
