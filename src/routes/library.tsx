import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AllAccessShell } from "@/components/all-access/all-access-shell";
import { MemberDownloads } from "@/components/all-access/member-downloads";
import { useAllAccess } from "@/lib/all-access-provider";
import { useAuth } from "@/hooks/use-auth";
import { listStoreBeats } from "@/lib/store.functions";

const TITLE = "Downloads — MYBEATCATALOG";
const DESCRIPTION = "Open your saved download history.";

export const Route = createFileRoute("/library")({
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
  component: LibraryPage,
});

function LibraryPage() {
  const { beats } = Route.useLoaderData();
  const { user, loading } = useAuth();
  const { state, hydrated } = useAllAccess();
  if (loading)
    return (
      <AllAccessShell current="library">
        <p role="status" className="p-8 text-center text-sm text-muted-foreground">
          Loading your library…
        </p>
      </AllAccessShell>
    );
  if (!loading && !user)
    return (
      <AllAccessShell current="library">
        <div className="p-8 text-center">
          <h1 className="text-2xl font-bold">Log in to open your library</h1>
          <Link
            to="/login"
            search={{ redirect: "/library" }}
            className="mt-5 inline-flex h-11 items-center rounded-xl bg-action px-5 text-sm font-bold text-primary-foreground"
          >
            Log in
          </Link>
          <Link
            to="/"
            className="mt-3 flex min-h-11 items-center justify-center text-sm font-semibold underline"
          >
            Back to beats
          </Link>
        </div>
      </AllAccessShell>
    );
  if (user && hydrated && state.member.status === "none" && state.claims.length === 0)
    return (
      <AllAccessShell current="library">
        <section className="mx-auto max-w-lg p-6">
          <h1 className="text-2xl font-bold">Your downloads</h1>
          <p className="mt-3 text-sm text-muted-foreground">No saved downloads in this account.</p>
          <Link to="/" className="mt-5 inline-flex min-h-11 items-center underline">
            Back to beats
          </Link>
        </section>
      </AllAccessShell>
    );
  return (
    <AllAccessShell current="library">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
        <Link
          to="/members"
          className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Access
        </Link>
        <MemberDownloads beats={beats} />
      </div>
    </AllAccessShell>
  );
}
