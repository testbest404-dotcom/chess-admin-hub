import { keepPreviousData, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageError } from "@/components/admin/PageError";
import { PlanBadge } from "@/components/admin/PlanBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PAGE_SIZE } from "@/lib/admin-tables";
import { listPlayers } from "@/lib/admin.functions";
import { ANY, filtersActive, NO_PLAN } from "@/lib/player-filters";

const playersQuery = (page: number, q: string, plan: string, status: string) =>
  queryOptions({
    queryKey: ["players", page, q, plan, status],
    queryFn: () => listPlayers({ data: { page, q, plan, status } }),
    placeholderData: keepPreviousData,
  });

export const Route = createFileRoute("/players/")({
  validateSearch: (search: Record<string, unknown>) => ({
    page: Math.max(1, Number(search["page"]) || 1),
    q: typeof search["q"] === "string" ? search["q"] : "",
    plan: typeof search["plan"] === "string" && search["plan"] ? search["plan"] : ANY,
    status: typeof search["status"] === "string" && search["status"] ? search["status"] : ANY,
  }),
  loaderDeps: ({ search }) => ({ page: search.page, q: search.q, plan: search.plan, status: search.status }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(playersQuery(deps.page, deps.q, deps.plan, deps.status)),
  head: () => ({
    meta: [
      { title: "Players · Chess Admin" },
      { name: "description", content: "Every player with their plan and tokens." },
      { property: "og:title", content: "Players · Chess Admin" },
      { property: "og:description", content: "Every player with their plan and tokens." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Players,
  errorComponent: () => <PageError title="Couldn't load players" />,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

function Players() {
  const { page, q, plan, status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, isFetching } = useSuspenseQuery(playersQuery(page, q, plan, status));
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);
  const players = data?.players ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = filtersActive(plan, status, q);

  const setFilter = (key: "plan" | "status", value: string) =>
    void navigate({ search: (s) => ({ ...s, page: 1, [key]: value }) });

  return (
    <AdminShell>
      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Players</p>
      <h1 className="text-3xl font-semibold tracking-tight">Players</h1>
      <p className="mt-1 text-muted-foreground">{total} {total === 1 ? "player" : "players"}{filtered ? " matching your filters" : ""}</p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <form className="flex min-w-0 flex-1 gap-2 sm:max-w-md"
          onSubmit={(e) => { e.preventDefault(); void navigate({ search: (s) => ({ ...s, page: 1, q: search }) }); }}>
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, username, email or ID…" className="pl-9" aria-label="Search players" />
          </div>
          <Button type="submit" variant="secondary" size="icon" title="Search players" aria-label="Search players"><Search className="size-4" /></Button>
        </form>

        <Select value={plan} onValueChange={(v) => setFilter("plan", v)}>
          <SelectTrigger className="w-[9.5rem] shrink-0" aria-label="Filter by plan">
            <SelectValue placeholder="All plans" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All plans</SelectItem>
            <SelectItem value={NO_PLAN}>Free / no plan</SelectItem>
            {(data?.plans ?? []).map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={(v) => setFilter("status", v)}>
          <SelectTrigger className="w-[9.5rem] shrink-0" aria-label="Filter by status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All statuses</SelectItem>
            {(data?.statuses ?? []).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>

        {filtered && (
          <Button variant="ghost" size="sm" className="shrink-0"
            onClick={() => void navigate({ search: { page: 1, q: "", plan: ANY, status: ANY } })}>
            <X className="size-4" />Clear filters
          </Button>
        )}
      </div>

      {data?.error && <p className="mt-4 text-destructive">{data.error}</p>}

      <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
        <table aria-busy={isFetching} className="w-full min-w-[700px] text-sm">
          <thead>
            <tr className="border-b text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-2.5 font-normal">Player</th>
              <th className="px-4 py-2.5 font-normal">Plan</th>
              <th className="px-4 py-2.5 font-normal">Status</th>
              <th className="px-4 py-2.5 text-right font-normal">Tokens</th>
              <th className="px-4 py-2.5 font-normal">Joined</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {players.map((p) => (
              <tr key={p.user_id} className="group cursor-pointer hover:bg-accent/40"
                onClick={() => void navigate({ to: "/players/$userId", params: { userId: p.user_id } })}>
                <td className="px-4 py-3">
                  <Link to="/players/$userId" params={{ userId: p.user_id }} className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <span className="size-8 shrink-0 rounded-full" style={{ backgroundColor: p.avatar_color }} aria-hidden />
                    <span className="min-w-0 max-w-64">
                      <span className="block truncate font-medium">{p.display_name || p.username || "Unnamed"}</span>
                      <span className="block truncate text-muted-foreground">{p.email || "No email"}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3"><PlanBadge plan={p.plan} /></td>
                <td className="px-4 py-3 text-muted-foreground">{p.status ?? "—"}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{p.balance ?? "—"}</td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">{new Date(p.joined_at).toLocaleDateString()}</td>
                <td className="px-2"><ChevronRight className="size-4 text-muted-foreground group-hover:text-primary" /></td>
              </tr>
            ))}
            {players.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No players{filtered ? " match your filters" : ""}.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>Page {page} of {pages}</span>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => void navigate({ search: (s) => ({ ...s, page: page - 1 }) })}>Previous</Button>
          <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => void navigate({ search: (s) => ({ ...s, page: page + 1 }) })}>Next</Button>
        </div>
      </div>
    </AdminShell>
  );
}
