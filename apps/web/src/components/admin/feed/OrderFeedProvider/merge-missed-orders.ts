import type { OrderSummary } from "@shelfwise/shared";

import { MAX_ITEMS } from "./OrderFeedProvider.constants";
import { FeedItem } from "./OrderFeedProvider.types";

/** Orders that changed while offline: new rows on top, known rows get their status. */
export function mergeMissedOrders(items: FeedItem[], missed: OrderSummary[]): FeedItem[] {
  const known = new Set(items.flatMap((i) => (i.kind === "order" ? [i.orderId] : [])));
  const byId = new Map(missed.map((o) => [o.id, o]));
  const updated = items.map((i) => {
    const order = i.kind === "order" ? byId.get(i.orderId) : undefined;
    return order && i.kind === "order" ? { ...i, status: order.status } : i;
  });
  const added: FeedItem[] = missed
    .filter((o) => !known.has(o.id))
    .map((o) => ({
      kind: "order",
      key: `order-${o.id}`,
      orderId: o.id,
      number: o.number,
      totalCents: o.totalCents,
      itemCount: o.itemCount,
      status: o.status,
      at: o.createdAt,
    }));
  return [...added, ...updated].slice(0, MAX_ITEMS);
}
