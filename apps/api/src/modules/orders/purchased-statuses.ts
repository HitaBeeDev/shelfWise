import { type OrderStatus, Prisma } from "../../generated/prisma/client.js";

/**
 * Paid and not refunded: what counts as bought (reviews, shelves, series), as sold
 * (bestselling) and as revenue. Authorized orders aren't paid yet.
 */
export const PURCHASED_STATUSES: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

/** The same list for raw SQL: `o.status IN (${PURCHASED_STATUSES_SQL})`. */
export const PURCHASED_STATUSES_SQL = Prisma.join(
  PURCHASED_STATUSES.map((status) => Prisma.sql`${status}::order_status`),
);
