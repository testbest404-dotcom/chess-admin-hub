import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageError } from "@/components/admin/PageError";
import { PlanBadge } from "@/components/admin/PlanBadge";
import { getOverview } from "@/lib/admin.functions";

const overviewQuery = queryOptions({ queryKey: ["overview"], queryFn: () => getOverview() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview · Chess Admin" },
      { name: "description", content: "Snapshot of players, plans and tokens." },
      { property: "og:title", content: "Overview · Chess Admin" },
      { property: "og:description", content: "Snapshot of players, plans and tokens." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  component: Overview,
  errorComponent: () => <PageError title="Couldn't load the overview" />,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border bg-card p-5">
      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Overview() {
  const { data } = useSuspenseQuery(overviewQuery);
  const count = (n: string) => data.counts.find((c) => c.table === n)?.count ?? 0;
  const paid = Object.values(data.planCounts).reduce((a, b) => a + b, 0);

  return (
    <AdminShell>
      <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
      <p className="mt-1 text-muted-foreground">Players, subscriptions and recent activity.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Link to="/players" search={{ page: 1, q: "" }}><Stat label="Players" value={count("profiles")} /></Link>
        <Stat label="Active plans" value={paid} />
        <Stat label="Tokens held" value={data.tokensInCirculation.toLocaleString()} />
        <Link to="/messages" search={{ page: 1, q: "", type: "", read: "" }}><Stat label="Messages" value={count("messages")} /></Link>
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section className="min-w-0">
          <h2 className="border-b py-3 font-medium">Newest players</h2>
          <ul className="divide-y">
            {data.recent.map((p) => (
              <li key={p.user_id}>
                <Link to="/players/$userId" params={{ userId: p.user_id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-2 py-3 hover:bg-accent/40">
                <span className="size-8 rounded-full" style={{ backgroundColor: p.avatar_color }} aria-hidden />
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.display_name || p.username || "Unnamed"}</p>
                  <p className="truncate text-sm text-muted-foreground">{p.email || p.user_id}</p>
                </div>
                <span className="font-mono text-xs text-muted-foreground">{new Date(p.joined_at).toLocaleDateString()}</span>
                </Link>
              </li>
            ))}
            {data.recent.length === 0 && <li className="px-5 py-6 text-sm text-muted-foreground">No players yet.</li>}
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className="border-b py-3 font-medium">Plans in use</h2>
          <ul className="divide-y">
            {["Basic", "Gold", "Platinum", "Diamond"].map((p) => (
              <li key={p} className="flex items-center justify-between py-3 text-sm">
                <PlanBadge plan={p} /><span className="font-mono tabular-nums">{data.planCounts[p] ?? 0}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

    </AdminShell>
  );
}
