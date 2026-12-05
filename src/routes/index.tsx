import type { ReactNode } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageError } from "@/components/admin/PageError";
import { PlanBadge } from "@/components/admin/PlanBadge";
import { getDashboard, getOverview } from "@/lib/admin.functions";
import { CURRENCY, monthlyCounts, money, revenueSummary } from "@/lib/revenue";
import { ANY } from "@/lib/player-filters";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";

const overviewQuery = queryOptions({ queryKey: ["overview"], queryFn: () => getOverview() });
const dashboardQuery = queryOptions({ queryKey: ["dashboard"], queryFn: () => getDashboard() });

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
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(overviewQuery),
    context.queryClient.ensureQueryData(dashboardQuery),
  ]),
  component: Overview,
  errorComponent: () => <PageError title="Couldn't load the overview" />,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

function Stat({ label, value, hint, accent }: { label: string; value: string | number; hint?: string; accent?: boolean }) {
  return (
    <div className={"h-full rounded-lg border bg-card p-5" + (accent ? " border-primary/50" : "")}>
      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={"mt-2 text-3xl font-semibold tabular-nums" + (accent ? " text-primary" : "")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Overview() {
  const { data } = useSuspenseQuery(overviewQuery);
  const { data: dash } = useSuspenseQuery(dashboardQuery);
  const rev = revenueSummary(dash.subs);
  const signups = monthlyCounts(dash.joins, 6);
  const tokenFlow = monthlyCounts([], 6).map((m) => {
    const rows = dash.ledger.filter((l) => l.created_at.slice(0, 7) === m.month);
    return {
      label: m.label,
      earned: rows.filter((r) => r.delta > 0).reduce((a, r) => a + r.delta, 0),
      spent: rows.filter((r) => r.delta < 0).reduce((a, r) => a - r.delta, 0),
    };
  });
  const statusData = Object.entries(rev.statusCounts).map(([status, value]) => ({ status, value }));
  const count = (n: string) => data.counts.find((c) => c.table === n)?.count ?? 0;
  const paid = Object.values(data.planCounts).reduce((a, b) => a + b, 0);

  return (
    <AdminShell>
      <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
      <p className="mt-1 text-muted-foreground">Players, subscriptions and recent activity.</p>

      <h2 className="mt-8 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Revenue · {CURRENCY}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat accent label="Monthly revenue" value={money(rev.mrr)} hint="From active paid plans" />
        <Stat label="Yearly run rate" value={money(rev.arr)} hint="Monthly revenue × 12" />
        <Stat label="Paying players" value={rev.paying} hint={`${money(rev.arpu)} average each`} />
        <Stat label="In free trial" value={money(rev.trialValue)} hint="Monthly value if trials convert" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Revenue by plan" sub="Active players × monthly price">
          <ChartContainer config={revConfig} className="aspect-auto h-56 w-full">
            <BarChart data={rev.byPlan.filter((p) => p.price > 0)} margin={{ left: 0, right: 8 }}>
              <CartesianGrid vertical={false} strokeOpacity={0.15} />
              <XAxis dataKey="plan" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar isAnimationActive={false} dataKey="revenue" fill="var(--color-revenue)" radius={4} />
            </BarChart>
          </ChartContainer>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th className="py-1 font-normal">Plan</th><th className="font-normal">Price</th><th className="font-normal">Active</th><th className="font-normal">Trial</th><th className="text-right font-normal">Monthly</th></tr>
            </thead>
            <tbody className="tabular-nums">
              {rev.byPlan.map((p) => (
                <tr key={p.plan} className="border-t">
                  <td className="py-2"><PlanBadge plan={p.plan} /></td>
                  <td>{p.price ? money(p.price) : "Free"}</td><td>{p.active}</td><td>{p.trialing}</td>
                  <td className="text-right font-medium">{money(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Plan status" sub="All subscriptions">
          <ChartContainer config={statusConfig} className="mx-auto aspect-auto h-56 w-full">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="status" hideLabel />} />
              <Pie isAnimationActive={false} data={statusData} cx="50%" cy="50%" dataKey="value" nameKey="status" innerRadius={55} outerRadius={85} paddingAngle={2}>
                {statusData.map((d) => <Cell key={d.status} fill={statusConfig[d.status as keyof typeof statusConfig]?.color ?? "var(--chart-4)"} />)}
              </Pie>
            </PieChart>
          </ChartContainer>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {statusData.map((d) => (
              <li key={d.status} className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: statusConfig[d.status as keyof typeof statusConfig]?.color ?? "var(--chart-4)" }} />
                <span className="capitalize text-muted-foreground">{d.status.replace("_", " ")}</span>
                <span className="ml-auto tabular-nums">{d.value}</span>
              </li>
            ))}
            {statusData.length === 0 && <li className="text-muted-foreground">No subscriptions yet.</li>}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="New players" sub="Sign-ups, last 6 months">
          <ChartContainer config={signupConfig} className="aspect-auto h-52 w-full">
            <AreaChart data={signups} margin={{ left: 0, right: 8 }}>
              <CartesianGrid vertical={false} strokeOpacity={0.15} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area isAnimationActive={false} dataKey="count" type="monotone" fill="var(--color-count)" fillOpacity={0.25} stroke="var(--color-count)" />
            </AreaChart>
          </ChartContainer>
        </Panel>
        <Panel title="Token flow" sub="Earned vs spent, last 6 months">
          <ChartContainer config={tokenConfig} className="aspect-auto h-52 w-full">
            <BarChart data={tokenFlow} margin={{ left: 0, right: 8 }}>
              <CartesianGrid vertical={false} strokeOpacity={0.15} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={40} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar isAnimationActive={false} dataKey="earned" fill="var(--color-earned)" radius={3} />
              <Bar isAnimationActive={false} dataKey="spent" fill="var(--color-spent)" radius={3} />
            </BarChart>
          </ChartContainer>
        </Panel>
      </div>

      <h2 className="mt-8 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Players</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Link to="/players" search={{ page: 1, q: "", plan: ANY, status: ANY }}><Stat label="Players" value={count("profiles")} /></Link>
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

const revConfig = { revenue: { label: "Monthly", color: "var(--chart-1)" } } satisfies ChartConfig;
const statusConfig = {
  active: { label: "Active", color: "var(--chart-2)" },
  trialing: { label: "Trialing", color: "var(--chart-1)" },
  past_due: { label: "Past due", color: "var(--chart-5)" },
  canceled: { label: "Canceled", color: "var(--chart-3)" },
} satisfies ChartConfig;
const signupConfig = { count: { label: "Sign-ups", color: "var(--chart-3)" } } satisfies ChartConfig;
const tokenConfig = {
  earned: { label: "Earned", color: "var(--chart-2)" },
  spent: { label: "Spent", color: "var(--chart-5)" },
} satisfies ChartConfig;

function Panel({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-lg border bg-card p-5">
      <h3 className="font-medium">{title}</h3>
      <p className="mb-4 text-xs text-muted-foreground">{sub}</p>
      {children}
    </section>
  );
}
