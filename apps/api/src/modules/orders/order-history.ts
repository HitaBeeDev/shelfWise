import type { Order } from "@shelfwise/shared";

import type { OrderRow } from "./order-row.js";

/**
 * Orders from before `order_status_events` existed have no events, so their timeline is
 * derived from the timestamps they have.
 */
export function orderHistory(
  order: Pick<OrderRow, "status" | "createdAt" | "authorizedAt" | "updatedAt"> & {
    statusEvents?: OrderRow["statusEvents"];
  },
): Order["history"] {
  if (order.statusEvents?.length) {
    return order.statusEvents.map((e) => ({ status: e.status, at: e.at.toISOString() }));
  }
  const history: Order["history"] = [{ status: "PENDING", at: order.createdAt.toISOString() }];
  if (order.authorizedAt) {
    history.push({ status: "AUTHORIZED", at: order.authorizedAt.toISOString() });
  }
  if (order.status !== "PENDING" && order.status !== "AUTHORIZED") {
    history.push({ status: order.status, at: order.updatedAt.toISOString() });
  }
  return history;
}
