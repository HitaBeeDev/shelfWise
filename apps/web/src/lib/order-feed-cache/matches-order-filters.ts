import { type AdminOrderListQueryInput, type OrderSummary } from "@shelfwise/shared";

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
