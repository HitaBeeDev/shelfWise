"use client";

import { type Order } from "@shelfwise/shared";

/** Shipments list lines by title and quantity. */
export function unshippedLines(order: Order) {
  const sent = new Map<string, number>();
  for (const s of order.shipments) {
    for (const i of s.items) sent.set(i.title, (sent.get(i.title) ?? 0) + i.quantity);
  }
  return order.items.filter((item) => {
    const already = sent.get(item.title) ?? 0;
    sent.set(item.title, Math.max(0, already - item.quantity));
    return already < item.quantity;
  });
}
