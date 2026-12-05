// Filter rules for the players list. Plan and status live in the subscriptions
// table, so a filter resolves to a set of player ids before the profiles query runs.
export type SubRef = { user_id: string; plan: string | null; status: string | null };

/** Sentinel used by the dropdowns for "no filter on this field". */
export const ANY = "any";
/** Sentinel for players that have no subscription row (or no plan on it). */
export const NO_PLAN = "none";

export type PlayerFilter = { include: string[] } | { exclude: string[] };

/** null when nothing is filtered; otherwise which player ids the list may contain. */
export function playerFilter(subs: SubRef[], plan: string, status: string): PlayerFilter | null {
  if (plan === ANY && status === ANY) return null;
  if (plan === NO_PLAN) {
    // A player with no subscription row has no status either, so "no plan" + a status can't match.
    return status !== ANY ? { include: [] } : { exclude: subs.map((s) => s.user_id) };
  }
  const include = subs
    .filter((s) => (plan === ANY || s.plan === plan) && (status === ANY || s.status === status))
    .map((s) => s.user_id);
  return { include };
}

/** Distinct values actually present, so the dropdowns never offer an empty option. */
export function optionValues(subs: SubRef[], key: "plan" | "status"): string[] {
  return [...new Set(subs.map((s) => s[key]).filter((v): v is string => Boolean(v)))].sort();
}

/** True when the list is showing a subset of every player. */
export function filtersActive(plan: string, status: string, q: string): boolean {
  return plan !== ANY || status !== ANY || q.trim() !== "";
}
