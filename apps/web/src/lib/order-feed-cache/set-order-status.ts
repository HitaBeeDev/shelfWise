import { type Order, type OrderStatus } from "@shelfwise/shared";
import type { QueryClient } from "@tanstack/react-query";

import { adminKeys } from "../query-keys/admin-keys";
import { ordersPrefix } from "./order-feed-cache.constants";
import { OrderList } from "./order-feed-cache.types";

/** New status in every cached list row and in the cached detail. */
export function setOrderStatus(qc: QueryClient, orderId: string, status: OrderStatus, at: string) {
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
