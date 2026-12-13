import { Link } from "@tanstack/react-router";
import { Headphones, FlaskConical, Heart, Sparkles, Waves } from "lucide-react";
import type { ReactNode } from "react";
import { KrazyLogo } from "@/components/krazy-logo";
import { PlayerBar } from "@/components/store/player-bar";
import { useAllAccess } from "@/lib/all-access-provider";
import { cn } from "@/lib/utils";

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary",
        className,
      )}
    >
      <FlaskConical className="h-3 w-3" /> Interactive demo
    </span>
  );
}

const catalogLinks = [
  { to: "/", view: "browse", label: "Browse", icon: Waves },
  { to: "/", view: "new", label: "New Releases", icon: Sparkles },
  { to: "/", view: "saved", label: "Saved", icon: Heart },
] as const;

export function AllAccessShell({
  children,
  current,
}: {
  children: ReactNode;
  current: "access" | "members" | "library" | "admin";
}) {
  const { state } = useAllAccess();
  const hasMembership = state.member.status !== "none";
  return (
    <div className="flex h-[100dvh] min-h-0 flex-col bg-background text-foreground">
      <header className="shrink-0 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="MYBEATCATALOG home" className="mr-auto shrink-0">
            <KrazyLogo className="text-base sm:text-lg" />
          </Link>
          {current === "admin" ? <DemoBadge /> : null}
          <Link
            to="/"
            className="hidden min-h-11 items-center rounded-full border border-border px-4 text-xs font-semibold text-muted-foreground hover:text-foreground sm:inline-flex"
          >
            Browse catalog
          </Link>
          {hasMembership && current !== "members" && current !== "library" ? (
            <Link
              to="/members"
              className="hidden min-h-11 items-center gap-2 rounded-full bg-action px-4 text-xs font-bold text-primary-foreground sm:inline-flex"
            >
              <Headphones className="h-4 w-4" /> My Access
            </Link>
          ) : null}
        </div>
      </header>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">{children}</main>
      <PlayerBar />
      <nav
        aria-label="Catalog navigation"
        className="shrink-0 border-t border-border/70 bg-card/95 pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <ul className={cn("grid", hasMembership ? "grid-cols-4" : "grid-cols-3")}>
          {catalogLinks.map((item) => (
            <li key={item.view}>
              <Link
                to={item.to}
                search={{ view: item.view }}
                className="flex h-14 w-full flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground"
              >
                <item.icon
                  className={cn("h-[18px] w-[18px]", item.view === "saved" && "text-saved")}
                />
                {item.label}
              </Link>
            </li>
          ))}
          {hasMembership ? (
            <li>
              <Link
                to="/members"
                aria-current={current === "members" || current === "library" ? "page" : undefined}
                className={cn(
                  "flex h-14 w-full flex-col items-center justify-center gap-1 text-[10px] font-medium",
                  current === "members" || current === "library"
                    ? "text-primary"
                    : "text-muted-foreground",
                )}
              >
                <Headphones className="h-[18px] w-[18px]" /> My Access
              </Link>
            </li>
          ) : null}
        </ul>
      </nav>
    </div>
  );
}
