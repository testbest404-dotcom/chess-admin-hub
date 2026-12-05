import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LayoutDashboard, LogOut, Mail, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { logout } from "@/lib/admin.functions";
import { ANY } from "@/lib/player-filters";

export function AdminShell({ children }: { children: ReactNode }) {
  const [signingOut, setSigningOut] = useState(false);
  const doLogout = useServerFn(logout);
  const navigate = useNavigate();
  const linkCls =
    "flex items-center gap-2 rounded-md px-3 py-2.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-ring";
  const activeCls = "bg-sidebar-accent text-sidebar-primary";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[220px_minmax(0,1fr)]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-background focus:p-3">Skip to content</a>
      <aside className="relative border-b border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
          <span className="checker block size-7 shrink-0 rounded-sm border border-primary/60" aria-hidden />
          <div className="min-w-0">
            <p className="truncate font-semibold tracking-tight">Chess Admin</p>
            <p className="font-mono text-[11px] uppercase text-muted-foreground">Administration</p>
          </div>
        </div>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 px-3 pb-3 lg:block lg:space-y-2">
          <Link to="/" className={linkCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
            <LayoutDashboard className="size-4" /> Overview
          </Link>
          <Link to="/players" search={{ page: 1, q: "", plan: ANY, status: ANY }} className={linkCls} activeProps={{ className: activeCls }}><Users className="size-4" /> Players</Link>
          <Link to="/messages" search={{ page: 1, q: "", type: "", read: "" }} className={linkCls} activeProps={{ className: activeCls }}><Mail className="size-4" /> Messages</Link>
          <Button variant="ghost" size="icon" title="Sign out" aria-label="Sign out" disabled={signingOut}
            type="button"
            onClick={async () => {
              setSigningOut(true);
              try { await doLogout(); await navigate({ to: "/login" }); }
              catch { toast.error("Couldn't sign out. Try again."); setSigningOut(false); }
            }}
            className="absolute right-4 top-4 shrink-0 text-sidebar-foreground lg:static lg:ml-3 lg:mt-6"
          >
            <LogOut className="size-4" />
          </Button>
        </nav>
      </aside>
      <main id="main-content" className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><div className="mx-auto max-w-7xl">{children}</div></main>
    </div>
  );
}
