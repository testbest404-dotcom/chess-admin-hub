const STYLES: Record<string, string> = {
  Basic: "border-border text-muted-foreground",
  Gold: "border-primary/50 text-primary",
  Platinum: "border-chart-3/60 text-chart-3",
  Diamond: "border-chart-2/60 text-chart-2",
};

export function PlanBadge({ plan }: { plan: string | null }) {
  if (!plan) return <span className="whitespace-nowrap text-muted-foreground">No plan</span>;
  return (
    <span className={`inline-block whitespace-nowrap rounded border px-2 py-0.5 font-mono text-xs ${STYLES[plan] ?? "border-border"}`}>{plan}</span>
  );
}
