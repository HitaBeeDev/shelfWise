import {
  type AdminKpis,
  type AdminSocketEvent,
  type Order,
  type OrderStatus,
  orderSummaryOf,
} from "@shelfwise/shared";
import type { QueryClient } from "@tanstack/react-query";

import { adminKeys } from "../query-keys/admin-keys";
import { addPaidOrder } from "./add-paid-order";
import { insertOrder } from "./insert-order";
import { InventoryList } from "./order-feed-cache.types";
import { setOrderStatus } from "./set-order-status";
import { setStock } from "./set-stock";

export const PAID_OR_LATER: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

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
      insertOrder(qc, orderSummaryOf(order));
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
