import type { Order } from "@shelfwise/shared";

import type { OrderSnapshot } from "@/lib/checkout-handoff/checkout-handoff.types";

export function snapshotFromOrder(order: Order): OrderSnapshot {
  return {
    email: order.email,
    items: order.items.map((i) => ({
      title: i.title,
      format: i.format,
      quantity: i.quantity,
      lineTotalCents: i.lineTotalCents,
      gift: i.gift,
    })),
    totals: order.totals,
    shippingMethod: order.shippingMethod,
  };
}
