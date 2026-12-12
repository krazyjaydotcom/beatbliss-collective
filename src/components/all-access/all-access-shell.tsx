import { Link } from "@tanstack/react-router";
import { Crown, FlaskConical, LibraryBig, MessagesSquare } from "lucide-react";
import type { ReactNode } from "react";
import { KrazyLogo } from "@/components/krazy-logo";
import { PlayerBar } from "@/components/store/player-bar";
import { cn } from "@/lib/utils";

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-gold/35 bg-gold/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gold",
        className,
      )}
    >
      <FlaskConical className="h-3 w-3" /> Interactive demo
    </span>
  );
}

export function AllAccessShell({
  children,
  current,
  admin = false,
}: {
  children: ReactNode;
  current: "access" | "members" | "library" | "admin";
  admin?: boolean;
}) {
  const links = [
    { to: "/access", id: "access", label: "All Access", icon: Crown },
    { to: "/members", id: "members", label: "Members", icon: MessagesSquare },
    { to: "/library", id: "library", label: "Library", icon: LibraryBig },
  ] as const;

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col bg-background text-foreground">
      <header className="shrink-0 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="MYBEATCATALOG home" className="mr-auto shrink-0">
            <KrazyLogo className="text-base sm:text-lg" />
          </Link>
          <DemoBadge />
          <nav
            aria-label="All Access"
            className="order-last flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:w-auto"
          >
            {links.map((item) => (
              <Link
                key={item.id}
                to={item.to}
                aria-current={current === item.id ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors",
                  current === item.id
                    ? "bg-gold text-gold-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <item.icon className="h-3.5 w-3.5" /> {item.label}
              </Link>
            ))}
          </nav>
          <Link
            to="/access/admin"
            aria-current={current === "admin" ? "page" : undefined}
            className={cn(
              "hidden h-9 items-center rounded-full border px-3 text-[11px] font-semibold md:inline-flex",
              current === "admin"
                ? "border-gold/50 text-gold"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            Demo admin
          </Link>
        </div>
      </header>
      <div className="shrink-0 border-b border-gold/15 bg-gold/[0.045] px-4 py-2 text-center text-[11px] leading-relaxed text-muted-foreground sm:px-6">
        Preview data stays in this browser. No charge, real membership, file, license, or email is
        created.
        {admin ? " Admin controls below affect only the shared demo member." : ""}
      </div>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">{children}</main>
      <PlayerBar />
    </div>
  );
}
