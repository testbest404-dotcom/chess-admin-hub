// Client-safe revenue maths for the overview dashboard.
// PLAN_PRICES are monthly prices; placeholders until the owner confirms real ones.
export const CURRENCY = "USD";
export const PLAN_PRICES: Record<string, number> = { Basic: 0, Gold: 4.99, Platinum: 9.99, Diamond: 19.99 };
export const PLAN_ORDER = ["Basic", "Gold", "Platinum", "Diamond"];

export type SubLite = { plan: string; status: string };

/** Only active subscriptions earn money; trials are potential revenue. */
export function revenueSummary(subs: SubLite[]) {
  const byPlan = PLAN_ORDER.map((plan) => {
    const active = subs.filter((s) => s.plan === plan && s.status === "active").length;
    const trialing = subs.filter((s) => s.plan === plan && s.status === "trialing").length;
    const price = PLAN_PRICES[plan] ?? 0;
    return { plan, active, trialing, price, revenue: round(active * price) };
  });
  const mrr = round(byPlan.reduce((s, p) => s + p.revenue, 0));
  const trialValue = round(byPlan.reduce((s, p) => s + p.trialing * p.price, 0));
  const paying = byPlan.filter((p) => p.price > 0).reduce((s, p) => s + p.active, 0);
  const statusCounts: Record<string, number> = {};
  for (const s of subs) statusCounts[s.status] = (statusCounts[s.status] ?? 0) + 1;
  return { byPlan, mrr, arr: round(mrr * 12), trialValue, paying, arpu: paying ? round(mrr / paying) : 0, statusCounts };
}

/** Counts dates per month for the last `months` months, oldest first. */
export function monthlyCounts(dates: string[], months: number, now = new Date()) {
  const out: { month: string; label: string; count: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    out.push({ month: key, label: d.toLocaleString("en", { month: "short", timeZone: "UTC" }), count: 0 });
  }
  for (const iso of dates) {
    const m = out.find((o) => o.month === iso.slice(0, 7));
    if (m) m.count++;
  }
  return out;
}

export function money(n: number) {
  return new Intl.NumberFormat("en", { style: "currency", currency: CURRENCY }).format(n);
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
