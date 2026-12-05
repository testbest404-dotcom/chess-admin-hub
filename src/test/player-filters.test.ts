import { describe, expect, it } from "vitest";
import { ANY, filtersActive, NO_PLAN, optionValues, playerFilter } from "@/lib/player-filters";

// Values taken from the live database: Basic/active, Platinum/active, Diamond/trialing.
const subs = [
  { user_id: "u1", plan: "Basic", status: "active" },
  { user_id: "u2", plan: "Platinum", status: "active" },
  { user_id: "u3", plan: "Diamond", status: "trialing" },
];

describe("playerFilter", () => {
  it("applies no restriction when both dropdowns are on All", () => {
    expect(playerFilter(subs, ANY, ANY)).toBeNull();
  });

  it("keeps only the players on the chosen plan", () => {
    expect(playerFilter(subs, "Platinum", ANY)).toEqual({ include: ["u2"] });
  });

  it("keeps only the players with the chosen status", () => {
    expect(playerFilter(subs, ANY, "active")).toEqual({ include: ["u1", "u2"] });
  });

  it("requires both plan and status to match", () => {
    expect(playerFilter(subs, "Diamond", "active")).toEqual({ include: [] });
    expect(playerFilter(subs, "Diamond", "trialing")).toEqual({ include: ["u3"] });
  });

  it("excludes every subscription holder when asking for players with no plan", () => {
    expect(playerFilter(subs, NO_PLAN, ANY)).toEqual({ exclude: ["u1", "u2", "u3"] });
  });

  it("matches nobody for no plan combined with a status", () => {
    expect(playerFilter(subs, NO_PLAN, "active")).toEqual({ include: [] });
  });

  it("matches nobody for a plan no player is on", () => {
    expect(playerFilter(subs, "Gold", ANY)).toEqual({ include: [] });
  });
});

describe("optionValues", () => {
  it("lists each plan and status once, in order", () => {
    expect(optionValues(subs, "plan")).toEqual(["Basic", "Diamond", "Platinum"]);
    expect(optionValues(subs, "status")).toEqual(["active", "trialing"]);
  });
});

describe("filtersActive", () => {
  it("is false only for an unfiltered list", () => {
    expect(filtersActive(ANY, ANY, "")).toBe(false);
    expect(filtersActive(ANY, ANY, "  ")).toBe(false);
    expect(filtersActive("Gold", ANY, "")).toBe(true);
    expect(filtersActive(ANY, "active", "")).toBe(true);
    expect(filtersActive(ANY, ANY, "alex")).toBe(true);
  });
});
