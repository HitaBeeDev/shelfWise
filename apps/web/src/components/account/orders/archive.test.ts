import { describe, expect, it } from "vitest";

import { groupByMonth, monthKey, rangeLabel, STATUS_TONE } from "./archive";

describe("groupByMonth", () => {
  it("groups newest-first orders by month in Berlin, keeping their order", () => {
    const orders = [
      { id: "c", createdAt: "2026-12-07T10:00:00Z" },
      { id: "b", createdAt: "2026-12-01T10:00:00Z" },
      // 23:30 UTC on 30 Nov is already 1 Dec in Berlin.
      { id: "x", createdAt: "2026-11-30T23:30:00Z" },
      { id: "a", createdAt: "2026-11-02T10:00:00Z" },
    ];
    expect(groupByMonth(orders).map((g) => [g.month, g.orders.map((o) => o.id)])).toEqual([
      ["2026-12", ["c", "b", "x"]],
      ["2026-11", ["a"]],
    ]);
    expect(monthKey("2026-11-30T23:30:00Z")).toBe("2026-12");
  });
});

describe("rangeLabel", () => {
  const words = { any: "Any date", from: "From", until: "Until" };
  const f = (d: string) => d.slice(5);
  it("names the range by what is set", () => {
    expect(rangeLabel(undefined, undefined, f, words)).toBe("Any date");
    expect(rangeLabel("2026-12-01", undefined, f, words)).toBe("From 12-01");
    expect(rangeLabel(undefined, "2026-12-07", f, words)).toBe("Until 12-07");
    expect(rangeLabel("2026-12-01", "2026-12-07", f, words)).toBe("12-01 – 12-07");
  });
});

describe("STATUS_TONE", () => {
  it("marks delivery as done, unpaid as pending and cancellation as failed", () => {
    expect([STATUS_TONE.DELIVERED, STATUS_TONE.PENDING, STATUS_TONE.CANCELLED]).toEqual([
      "done",
      "pending",
      "failed",
    ]);
  });
});
