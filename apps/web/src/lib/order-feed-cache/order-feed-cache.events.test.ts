import { type AdminKpis, orderSummaryOf } from "@shelfwise/shared";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { adminKeys } from "../query-keys/admin-keys";
import { applyMissedOrders } from "./apply-missed-orders";
import { applyOrderFeedEvent } from "./apply-order-feed-event";
import { at, kpis, list, order, OrderList } from "./order-feed-cache.fixtures";

describe("applyOrderFeedEvent", () => {
  it("updates stock everywhere and counts a low-stock crossing once", async () => {
    const qc = new QueryClient();
    const row = { id: "prd_1", stock: 5 };
    qc.setQueryData(adminKeys.inventory({ lowStockOnly: "false" }), { items: [row] });
    qc.setQueryData(adminKeys.inventory({ lowStockOnly: "true" }), { items: [] });
    qc.setQueryData(adminKeys.books({}), { items: [row] });
    qc.setQueryData(adminKeys.kpis(), kpis);

    await applyOrderFeedEvent(
      qc,
      {
        name: "stock.low",
        payload: {
          productId: "prd_1",
          slug: "a-book",
          title: "A Book",
          stock: 2,
          threshold: 3,
          at,
        },
      },
      vi.fn(),
    );

    expect(
      qc.getQueryData<{ items: (typeof row)[] }>(adminKeys.inventory({ lowStockOnly: "false" }))!
        .items[0]!.stock,
    ).toBe(2);
    expect(qc.getQueryData<{ items: (typeof row)[] }>(adminKeys.books({}))!.items[0]!.stock).toBe(
      2,
    );
    expect(qc.getQueryData<AdminKpis>(adminKeys.kpis())!.lowStockCount).toBe(3);
    expect(qc.getQueryState(adminKeys.inventory({ lowStockOnly: "true" }))!.isInvalidated).toBe(
      true,
    );
  });
});

describe("applyMissedOrders", () => {
  it("adds missed orders and statuses once, however often it runs", () => {
    const qc = new QueryClient();
    const known = orderSummaryOf(order("1"));
    qc.setQueryData(adminKeys.orders({}), list([known]));
    qc.setQueryData(adminKeys.kpis(), kpis);
    const missed = list([
      orderSummaryOf(order("3", { status: "PAID", createdAt: "2026-11-03T10:05:00.000Z" })),
      orderSummaryOf(order("2", { createdAt: "2026-11-03T10:04:00.000Z" })),
      { ...known, status: "PAID" as const },
    ]);

    applyMissedOrders(qc, missed);
    applyMissedOrders(qc, missed); // the overlap window delivers some twice

    const items = qc.getQueryData<OrderList>(adminKeys.orders({}))!.items;
    expect(items.map((o) => [o.id, o.status])).toEqual([
      ["3", "PAID"],
      ["2", "PENDING"],
      ["1", "PAID"],
    ]);
    expect(qc.getQueryState(adminKeys.kpis())!.isInvalidated).toBe(true);
  });

  it("does nothing when nothing was missed", () => {
    const qc = new QueryClient();
    qc.setQueryData(adminKeys.kpis(), kpis);
    applyMissedOrders(qc, list([]));
    expect(qc.getQueryState(adminKeys.kpis())!.isInvalidated).toBe(false);
  });
});
