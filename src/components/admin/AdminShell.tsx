import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LayoutDashboard, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { TABLES } from "@/lib/admin-tables";
import { logout } from "@/lib/admin.functions";

const GROUPS = ["Players", "Economy", "Settings"] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const doLogout = useServerFn(logout);
  const navigate = useNavigate();
  const linkCls =
    "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
  const activeCls = "bg-sidebar-accent text-sidebar-primary";

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-sidebar-border bg-sidebar md:sticky md:top-0 md:h-screen md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="checker block size-7 shrink-0 rounded-sm border border-primary/60" aria-hidden />
          <div className="min-w-0">
            <p className="truncate font-semibold tracking-tight">Chess Admin</p>
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">database</p>
          </div>
        </div>
        <nav className="flex gap-4 overflow-x-auto px-3 pb-4 md:block md:space-y-5 md:overflow-visible">
          <Link to="/" className={linkCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
            <LayoutDashboard className="size-4" /> Overview
          </Link>
          {GROUPS.map((g) => (
            <div key={g} className="shrink-0">
              <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{g}</p>
              <div className="flex gap-1 md:block md:space-y-0.5">
                {g === "Players" && (
                  <Link to="/players" search={{ page: 1, q: "" }} className={linkCls} activeProps={{ className: activeCls }}>
                    Players
                  </Link>
                )}
                {g === "Players" && (
                  <Link to="/messages" search={{ page: 1, q: "", type: "", read: "" }} className={linkCls} activeProps={{ className: activeCls }}>
                    Messages
                  </Link>
                )}
                {TABLES.filter((t) => t.group === g && t.name !== "profiles" && t.name !== "messages").map((t) => (
                  <Link
                    key={t.name}
                    to="/tables/$table"
                    params={{ table: t.name }}
                    search={{ page: 1, q: "" }}
                    className={linkCls}
                    activeProps={{ className: activeCls }}
                  >
                    {t.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={async () => {
              await doLogout();
              await navigate({ to: "/login" });
            }}
            className={linkCls + " w-full shrink-0"}
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </nav>
      </aside>
      <main className="min-w-0 px-5 py-8 md:px-10">{children}</main>
    </div>
  );
}
