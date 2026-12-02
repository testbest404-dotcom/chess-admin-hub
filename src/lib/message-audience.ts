// Audience → recipient maths for the admin Messages screen.
// The number shown in the send button must be the number the message actually reaches,
// so both the label and the send path resolve the audience the same way.
export type Audience = "selected" | "all" | "plan";

const plural = (n: number) => (n === 1 ? "player" : "players");

/** Total recipients for the current audience, or null while the count is still loading. */
export function recipientTotal(audience: Audience, pickedCount: number, reachCount: number | null) {
  return audience === "selected" ? pickedCount : reachCount;
}

export function canSendToRecipients(count: number | null, counting: boolean, failed: boolean) {
  return count !== null && count > 0 && !counting && !failed;
}

export function sendButtonLabel(
  audience: Audience,
  plan: string,
  pickedCount: number,
  reachCount: number | null,
  pending: boolean,
) {
  if (pending) return "Sending…";
  if (audience === "selected") return `Send to ${pickedCount} ${plural(pickedCount)}`;
  const who = audience === "all" ? "all" : plan;
  return `Send to ${who} players (${reachCount ?? "…"})`;
}

export function recipientHint(audience: Audience, pickedCount: number, reachCount: number | null) {
  if (audience === "selected") return `${pickedCount} ${plural(pickedCount)} chosen`;
  if (reachCount === null) return "Counting players…";
  return `This message will reach ${reachCount} ${plural(reachCount)}`;
}
