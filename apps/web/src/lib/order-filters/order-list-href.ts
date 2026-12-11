import { OrderFilters } from "./order-filters.types";

/** `/account/orders?…` for these filters and page (page 1 and empty filters left out). */
export function orderListHref(filters: OrderFilters, page = 1): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters) as [string, string | undefined][]) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/account/orders?${search}` : "/account/orders";
}
