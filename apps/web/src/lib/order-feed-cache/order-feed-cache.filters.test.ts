import { type AdminKpis, type Order, orderSummaryOf } from "@shelfwise/shared";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { adminKeys } from "../query-keys/admin-keys";
import { applyOrderFeedEvent } from "./apply-order-feed-event";
import { matchesOrderFilters } from "./matches-order-filters";
import { at, kpis, list, order, OrderList } from "./order-feed-cache.fixtures";

describe("matchesOrderFilters", () => {
  const summary = orderSummaryOf(order("7"));
  it("follows the API's status, date and search rules", () => {
    expect(matchesOrderFilters({}, summary)).toBe(true);
    expect(matchesOrderFilters({ status: "PAID" }, summary)).toBe(false);
    expect(matchesOrderFilters({ from: "2026-11-04" }, summary)).toBe(false);
    expect(matchesOrderFilters({ to: "2026-11-03", q: "READER7" }, summary)).toBe(true);
  });
});

describe("applyOrderFeedEvent", () => {
  it("puts a new order on top of matching first pages, with one request", async () => {
    const qc = new QueryClient();
    const existing = orderSummaryOf(order("1"));
    qc.setQueryData(adminKeys.orders({ page: 1, limit: 2 }), list([existing], 1, 2, 3));
    qc.setQueryData(adminKeys.orders({ status: "PAID", page: 1, limit: 2 }), list([], 1, 2, 0));
    qc.setQueryData(adminKeys.orders({ page: 2, limit: 2 }), list([existing], 2, 2, 3));
    const fetchOrder = vi.fn((id: string) => Promise.resolve(order(id)));

    await applyOrderFeedEvent(
      qc,
      {
        name: "order.created",
        payload: { orderId: "9", number: "SW-2026-000009", totalCents: 2395, itemCount: 2, at },
      },
      fetchOrder,
    );

    expect(fetchOrder).toHaveBeenCalledTimes(1);
    const first = qc.getQueryData<OrderList>(adminKeys.orders({ page: 1, limit: 2 }))!;
    expect(first.items.map((o) => o.id)).toEqual(["9", "1"]);
    expect(first.pageInfo).toMatchObject({ totalItems: 4, totalPages: 2 });
    // PENDING doesn't belong in the PAID filter.
    expect(
      qc.getQueryData<OrderList>(adminKeys.orders({ status: "PAID", page: 1, limit: 2 }))!.items,
    ).toEqual([]);
    // Page 2 shifted: marked stale, not refetched.
    expect(qc.getQueryState(adminKeys.orders({ page: 2, limit: 2 }))!.isInvalidated).toBe(true);
  });
});

describe("applyOrderFeedEvent", () => {
  it("marks orders paid in lists, detail and KPIs without refetching", async () => {
    const qc = new QueryClient();
    qc.setQueryData(adminKeys.orders({}), list([orderSummaryOf(order("5"))]));
    qc.setQueryData(adminKeys.order("5"), order("5"));
    qc.setQueryData(adminKeys.kpis(), kpis);
    const fetchOrder = vi.fn();

    await applyOrderFeedEvent(
      qc,
      {
        name: "order.paid",
        payload: { orderId: "5", number: "SW-2026-000005", totalCents: 3000, itemCount: 1, at },
      },
      fetchOrder,
    );

    expect(fetchOrder).not.toHaveBeenCalled();
    expect(qc.getQueryData<OrderList>(adminKeys.orders({}))!.items[0]!.status).toBe("PAID");
    expect(qc.getQueryData<Order>(adminKeys.order("5"))!.history.at(-1)?.status).toBe("PAID");
    const next = qc.getQueryData<AdminKpis>(adminKeys.kpis())!;
    expect(next.revenueCents).toEqual({ today: 4000, last7Days: 8000, last30Days: 23000 });
    expect(next.orders.last30Days).toBe(11);
    expect(next.averageOrderValueCents).toBe(2091);
    expect(next.revenueSeries.at(-1)).toEqual({
      date: "2026-11-03",
      revenueCents: 4000,
      orders: 2,
    });
    expect(next.revenueSeries[0]!.revenueCents).toBe(3000);
  });
});
