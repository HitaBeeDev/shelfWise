import { type AdminOrderListQueryInput, orderStatusSchema } from "@shelfwise/shared";

/**
 * Admin order filters live in the URL (`/admin/orders?status=PAID&q=…&order=<id>`), so a
 * filtered view or an open order can be bookmarked and shared. Invalid values are dropped.
 */
export const ADMIN_ORDERS_PAGE_SIZE = 20;

export interface AdminOrdersView {
  query: AdminOrderListQueryInput & { page: number; limit: number };
  /** The order open in the detail drawer. */
  orderId?: string;
}

export const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function readAdminOrdersView(params: URLSearchParams): AdminOrdersView {
  const status = orderStatusSchema.safeParse(params.get("status"));
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const q = params.get("q")?.trim().slice(0, 100) ?? "";
  const page = Number(params.get("page"));
  return {
    query: {
      status: status.success ? status.data : undefined,
      from: DATE.test(from) ? from : undefined,
      to: DATE.test(to) ? to : undefined,
      q: q || undefined,
      page: Number.isInteger(page) && page > 0 ? page : 1,
      limit: ADMIN_ORDERS_PAGE_SIZE,
    },
    orderId: params.get("order") || undefined,
  };
}
