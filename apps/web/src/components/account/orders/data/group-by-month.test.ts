import { expect, it } from "vitest";

import { groupByMonth } from "./group-by-month";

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
});
