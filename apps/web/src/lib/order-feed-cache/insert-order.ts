import { type AdminOrderListQueryInput, type OrderSummary } from "@shelfwise/shared";
import type { QueryClient } from "@tanstack/react-query";

import { matchesOrderFilters } from "./matches-order-filters";
import { ordersPrefix } from "./order-feed-cache.constants";
import { OrderList } from "./order-feed-cache.types";

/** Puts a new order on top of every cached first page it belongs to. */
export function insertOrder(qc: QueryClient, summary: OrderSummary) {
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
