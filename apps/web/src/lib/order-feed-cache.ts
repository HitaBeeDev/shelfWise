import type {
  AdminKpis,
  AdminOrderListQueryInput,
  AdminSocketEvent,
  EndpointResponse,
  Order,
  OrderStatus,
  OrderSummary,
} from "@shelfwise/shared";
import type { QueryClient } from "@tanstack/react-query";

import { adminKeys } from "./query-keys";

/**
 * Applies live admin events to the TanStack Query cache with `setQueryData`, so open
 * tables and the dashboard update in place. Nothing here refetches a whole list: a new
 * order costs at most one request (its detail, for the email the event doesn't carry);
 * anything that can't be patched exactly is only marked stale (`refetchType: "none"`)
 * and reloads the next time someone looks at it.
 */

type OrderList = EndpointResponse<"admin.orders.list">;
type InventoryList = EndpointResponse<"admin.inventory.list">;
type BookList = EndpointResponse<"admin.books.list">;

const PAID_OR_LATER: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

const ordersPrefix = [...adminKeys.all, "orders"] as const;

export function toSummary(order: Order): OrderSummary {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    email: order.email,
    createdAt: order.createdAt,
    totalCents: order.totals.totalCents,
    itemCount: order.items.reduce((n, i) => n + i.quantity, 0),
  };
}

/** Would the API put this order in a list with these filters? (Same rules as the API.) */
export function matchesOrderFilters(filters: AdminOrderListQueryInput, order: OrderSummary) {
  const day = order.createdAt.slice(0, 10);
  const q = filters.q?.toLowerCase();
  return (
    (!filters.status || filters.status === order.status) &&
    (!filters.from || day >= filters.from) &&
    (!filters.to || day <= filters.to) &&
    (!q || order.number.toLowerCase().includes(q) || order.email.toLowerCase().includes(q))
  );
}

/** Puts a new order on top of every cached first page it belongs to. */
function insertOrder(qc: QueryClient, summary: OrderSummary) {
  for (const [key, data] of qc.getQueriesData<OrderList>({ queryKey: ordersPrefix })) {
    if (!data) continue;
    const filters = (key[2] ?? {}) as AdminOrderListQueryInput;
    if (!matchesOrderFilters(filters, summary)) continue;
    if (data.items.some((o) => o.id === summary.id)) continue;
    if (Number(filters.page ?? 1) > 1) {
      // Everything on later pages shifted by one: reload when opened.
      void qc.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
      continue;
    }
    const totalItems = data.pageInfo.totalItems + 1;
    qc.setQueryData<OrderList>(key, {
      items: [summary, ...data.items].slice(0, data.pageInfo.limit),
      pageInfo: {
        ...data.pageInfo,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / data.pageInfo.limit)),
      },
    });
  }
}

/** New status in every cached list row and in the cached detail. */
function setOrderStatus(qc: QueryClient, orderId: string, status: OrderStatus, at: string) {
  for (const [key, data] of qc.getQueriesData<OrderList>({ queryKey: ordersPrefix })) {
    if (!data?.items.some((o) => o.id === orderId && o.status !== status)) continue;
    qc.setQueryData<OrderList>(key, {
      ...data,
      items: data.items.map((o) => (o.id === orderId ? { ...o, status } : o)),
    });
  }
  qc.setQueryData<Order>(adminKeys.order(orderId), (order) =>
    order && order.status !== status
      ? { ...order, status, history: [...order.history, { status, at }] }
      : order,
  );
}

/** A newly paid order adds to today, 7 and 30 days, the AOV and today's chart column. */
function addPaidOrder(kpis: AdminKpis, totalCents: number): AdminKpis {
  const add = (p: AdminKpis["orders"], n: number) => ({
    today: p.today + n,
    last7Days: p.last7Days + n,
    last30Days: p.last30Days + n,
  });
  const revenueCents = add(kpis.revenueCents, totalCents);
  const orders = add(kpis.orders, 1);
  const series = [...kpis.revenueSeries];
  const today = series.at(-1);
  if (today) {
    series[series.length - 1] = {
      ...today,
      revenueCents: today.revenueCents + totalCents,
      orders: today.orders + 1,
    };
  }
  return {
    ...kpis,
    revenueCents,
    orders,
    averageOrderValueCents: Math.round(revenueCents.last30Days / orders.last30Days),
    revenueSeries: series,
  };
}

function setStock(qc: QueryClient, productId: string, stock: number) {
  const patch = <T extends { items: { id: string; stock: number }[] }>(prefix: string) => {
    for (const [key, data] of qc.getQueriesData<T>({ queryKey: [...adminKeys.all, prefix] })) {
      if (!data?.items.some((r) => r.id === productId)) continue;
      qc.setQueryData<T>(key, {
        ...data,
        items: data.items.map((r) => (r.id === productId ? { ...r, stock } : r)),
      });
    }
  };
  patch<InventoryList>("inventory");
  patch<BookList>("books");
  qc.setQueryData<{ stock: number }>(adminKeys.book(productId), (book) =>
    book ? { ...book, stock } : book,
  );
}

export async function applyOrderFeedEvent(
  qc: QueryClient,
  event: AdminSocketEvent,
  fetchOrder: (id: string) => Promise<Order>,
): Promise<void> {
  const stale = (key: readonly unknown[]) =>
    void qc.invalidateQueries({ queryKey: key, refetchType: "none" });

  switch (event.name) {
    case "order.created": {
      const order = await qc.fetchQuery({
        queryKey: adminKeys.order(event.payload.orderId),
        queryFn: () => fetchOrder(event.payload.orderId),
      });
      insertOrder(qc, toSummary(order));
      stale([...adminKeys.all, "customers"]);
      return;
    }
    case "order.paid": {
      setOrderStatus(qc, event.payload.orderId, "PAID", event.payload.at);
      qc.setQueryData<AdminKpis>(adminKeys.kpis(), (kpis) =>
        kpis ? addPaidOrder(kpis, event.payload.totalCents) : kpis,
      );
      stale([...adminKeys.all, "customers"]);
      return;
    }
    case "order.status_changed": {
      const { orderId, from, to, at } = event.payload;
      setOrderStatus(qc, orderId, to, at);
      // A refund takes revenue back out; the totals per period need the server.
      if (PAID_OR_LATER.includes(from) && !PAID_OR_LATER.includes(to)) {
        void qc.invalidateQueries({ queryKey: adminKeys.kpis() });
        stale([...adminKeys.all, "customers"]);
      }
      return;
    }
    case "stock.low": {
      setStock(qc, event.payload.productId, event.payload.stock);
      // Sent once per crossing, so the count goes up by exactly one.
      qc.setQueryData<AdminKpis>(adminKeys.kpis(), (kpis) =>
        kpis ? { ...kpis, lowStockCount: kpis.lowStockCount + 1 } : kpis,
      );
      // Rows newly at/below their threshold belong in the "low stock only" view.
      for (const [key] of qc.getQueriesData<InventoryList>({
        queryKey: [...adminKeys.all, "inventory"],
      })) {
        const filters = key[2] as { lowStockOnly?: string } | undefined;
        if (filters?.lowStockOnly === "true") stale(key);
      }
      return;
    }
  }
}

/**
 * After a reconnect: orders that changed while the feed was offline (`updatedSince`).
 * Idempotent, so the overlapping window is safe. One list request did the fetching; what
 * the summaries can't tell exactly (revenue, stock) is refetched once, only if needed.
 */
export function applyMissedOrders(
  qc: QueryClient,
  missed: OrderList,
  at = new Date().toISOString(),
): void {
  if (missed.items.length === 0) return;
  // Oldest first, so the newest ends up on top of the lists.
  for (const summary of [...missed.items].reverse()) {
    insertOrder(qc, summary);
    setOrderStatus(qc, summary.id, summary.status, at);
  }
  // More changed than one page shows: the lists can't be patched reliably.
  if (missed.pageInfo.totalItems > missed.items.length) {
    void qc.invalidateQueries({ queryKey: ordersPrefix });
  }
  // Payments, refunds and the stock they moved: the server has the exact numbers.
  void qc.invalidateQueries({ queryKey: adminKeys.kpis() });
  void qc.invalidateQueries({ queryKey: [...adminKeys.all, "inventory"] });
  void qc.invalidateQueries({ queryKey: [...adminKeys.all, "books"] });
  void qc.invalidateQueries({ queryKey: [...adminKeys.all, "customers"], refetchType: "none" });
}
