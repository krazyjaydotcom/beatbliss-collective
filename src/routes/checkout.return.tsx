import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/checkout/return")({
  validateSearch: (s: Record<string, unknown>): { session_id?: string } => ({
    session_id: typeof s.session_id === "string" ? s.session_id : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Checkout return — MYBEATCATALOG" },
      { name: "description", content: "Return to your music and member account on MYBEATCATALOG." },
      { property: "og:title", content: "Checkout return — MYBEATCATALOG" },
      {
        property: "og:description",
        content: "Return to your music and member account on MYBEATCATALOG.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutReturn,
});

function CheckoutReturn() {
  const { session_id } = Route.useSearch();

  return (
    <div className="min-h-[100dvh] py-6 bg-background flex items-center justify-center px-4">
      <div className="max-w-md text-center">
        {session_id ? (
          <>
            <CheckCircle2 className="mx-auto h-16 w-16 text-primary" />
            <h1 className="mt-6 text-3xl font-bold">Checkout returned</h1>
            <p className="mt-2 text-muted-foreground">
              Your access and delivery are confirmed after payment is verified. If your purchase
              included an account claim, check your email for its private link.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button variant="hero" size="lg" asChild>
                <Link to="/login">Log in</Link>
              </Button>
              <Button variant="heroOutline" size="lg" asChild>
                <Link to="/account">Already claimed? Go to account</Link>
              </Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold">No checkout session provided</h1>
            <p className="mt-2 text-muted-foreground">
              Open the link from your checkout, or return to the beats. You have not been charged by
              visiting this page.
            </p>
            <Button variant="hero" size="lg" className="mt-8" asChild>
              <Link to="/">Back to home</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
