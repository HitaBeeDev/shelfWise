import {
  type AdminKpis,
  type EndpointResponse,
  type Order,
  type OrderSummary,
  orderSummaryOf,
} from "@shelfwise/shared";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { applyMissedOrders, applyOrderFeedEvent, matchesOrderFilters } from "./order-feed-cache";
import { adminKeys } from "./query-keys";

type OrderList = EndpointResponse<"admin.orders.list">;

const at = "2026-11-03T10:00:00.000Z";

function order(id: string, overrides: Partial<Order> = {}): Order {
  return {
    id,
    number: `SW-2026-${id.padStart(6, "0")}`,
    status: "PENDING",
    cancelReason: null,
    email: `reader${id}@example.com`,
    items: [
      {
        id: `i${id}`,
        productId: "prd_1",
        productSlug: "a-book",
        title: "A Book",
        authorNames: "An Author",
        format: "PAPERBACK",
        isbn: "9783161484100",
        coverId: null,
        quantity: 2,
        unitPriceCents: 1000,
        lineTotalCents: 2000,
        vatRateBps: 700,
        gift: null,
      },
    ],
    totals: {
      subtotalCents: 2000,
      shippingCents: 395,
      shippingDiscountCents: 0,
      totalCents: 2395,
      vatCents: 157,
      giftCardCents: 0,
    },
    currency: "EUR",
    shippingAddress: { fullName: "A", line1: "B", postalCode: "1", city: "C", country: "DE" },
    billingAddress: null,
    deliveryPoint: null,
    deliveryNote: null,
    shippingMethod: "STANDARD",
    promoCode: null,
    payment: null,
    trackingNumber: null,
    shipments: [],
    cancelledLines: [],
    history: [{ status: "PENDING", at }],
    createdAt: at,
    ...overrides,
  };
}

function list(items: OrderSummary[], page = 1, limit = 20, totalItems = items.length): OrderList {
  return {
    items,
    pageInfo: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
  };
}

const kpis: AdminKpis = {
  revenueCents: { today: 1000, last7Days: 5000, last30Days: 20000 },
  orders: { today: 1, last7Days: 4, last30Days: 10 },
  averageOrderValueCents: 2000,
  lowStockCount: 2,
  topBooks: [],
  revenueSeries: [
    { date: "2026-11-02", revenueCents: 3000, orders: 2 },
    { date: "2026-11-03", revenueCents: 1000, orders: 1 },
  ],
};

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
