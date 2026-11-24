import { type OrderStatus, orderStatusSchema } from "@shelfwise/shared";

/** "My orders" filters (CHECKLIST 25.9), as they live in the URL. */
export interface OrderFilters {
  q?: string;
  status?: OrderStatus;
  from?: string;
  to?: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** From the page's search params; anything malformed is dropped, not an error. */
export function parseOrderFilters(
  params: Record<string, string | string[] | undefined>,
): OrderFilters {
  const q = one(params.q)?.trim().slice(0, 100);
  const status = orderStatusSchema.safeParse(one(params.status));
  const from = one(params.from);
  const to = one(params.to);
  return {
    ...(q ? { q } : {}),
    ...(status.success ? { status: status.data } : {}),
    ...(from && DAY.test(from) ? { from } : {}),
    ...(to && DAY.test(to) ? { to } : {}),
  };
}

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

export const hasOrderFilters = (f: OrderFilters) => Boolean(f.q || f.status || f.from || f.to);
