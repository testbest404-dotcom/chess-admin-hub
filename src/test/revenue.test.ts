import { describe, expect, it } from "vitest";
import { monthlyCounts, revenueSummary } from "@/lib/revenue";

describe("revenueSummary", () => {
  it("counts only active paid plans as monthly revenue", () => {
    const r = revenueSummary([
      { plan: "Platinum", status: "active" },
      { plan: "Diamond", status: "trialing" },
      { plan: "Basic", status: "active" },
      { plan: "Gold", status: "canceled" },
    ]);
    expect(r.mrr).toBe(9.99);
    expect(r.arr).toBe(119.88);
    expect(r.trialValue).toBe(19.99);
    expect(r.paying).toBe(1);
  });
});

describe("monthlyCounts", () => {
  it("buckets dates into the last N months", () => {
    const r = monthlyCounts(["2026-12-01T00:00:00Z", "2026-11-05T00:00:00Z", "2025-01-01T00:00:00Z"], 3, new Date("2026-12-04T00:00:00Z"));
    expect(r.map((m) => m.count)).toEqual([0, 1, 1]);
  });
});
