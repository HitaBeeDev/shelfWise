import type { AdminSocketEvent } from "@shelfwise/shared";

import { MAX_ITEMS } from "./OrderFeedProvider.constants";
import { FeedItem } from "./OrderFeedProvider.types";

/** Newest first; an order's later events update its row instead of adding one. */
export function reduceFeed(items: FeedItem[], event: AdminSocketEvent): FeedItem[] {
  switch (event.name) {
    case "order.created": {
      const { orderId, number, totalCents, itemCount, at } = event.payload;
      if (items.some((i) => i.kind === "order" && i.orderId === orderId)) return items;
      const row: FeedItem = {
        kind: "order",
        key: `order-${orderId}`,
        orderId,
        number,
        totalCents,
        itemCount,
        status: "PENDING",
        at,
      };
      return [row, ...items].slice(0, MAX_ITEMS);
    }
    case "order.paid":
    case "order.status_changed": {
      const status = event.name === "order.paid" ? "PAID" : event.payload.to;
      return items.map((i) =>
        i.kind === "order" && i.orderId === event.payload.orderId ? { ...i, status } : i,
      );
    }
    case "stock.low": {
      const { productId, title, stock, threshold, at } = event.payload;
      const row: FeedItem = {
        kind: "stock",
        key: `stock-${productId}-${at}`,
        productId,
        title,
        stock,
        threshold,
        at,
      };
      return [row, ...items].slice(0, MAX_ITEMS);
    }
  }
}
