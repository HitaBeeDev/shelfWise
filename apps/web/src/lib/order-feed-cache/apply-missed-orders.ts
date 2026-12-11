import type { QueryClient } from "@tanstack/react-query";

import { adminKeys } from "../query-keys/admin-keys";
import { insertOrder } from "./insert-order";
import { ordersPrefix } from "./order-feed-cache.constants";
import { OrderList } from "./order-feed-cache.types";
import { setOrderStatus } from "./set-order-status";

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
