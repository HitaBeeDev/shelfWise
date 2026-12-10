import { deliveryEstimate, type Order, type Shipment, simulateTracking } from "@shelfwise/shared";

/** Simulated carrier hours per real hour. */
export const CARRIER_SPEED = Number(process.env.DEMO_CARRIER_SPEED ?? 60);

export interface ShipmentRow {
  id: string;
  carrier: string;
  trackingNumber: string;
  shippedAt: Date;
  items: unknown;
}

/** A parcel with its simulated tracking events and the lines it carries. */
export function toShipment(
  row: ShipmentRow,
  order: { shippingMethod: Order["shippingMethod"]; items: { id: string; title: string }[] },
  now: Date = new Date(),
): Shipment {
  const events = simulateTracking({
    trackingNumber: row.trackingNumber,
    shippedAt: row.shippedAt,
    now,
    speed: CARRIER_SPEED,
  });
  const estimate = deliveryEstimate(row.shippedAt, order.shippingMethod);
  const lines = (row.items as { orderItemId: string; quantity: number }[]) ?? [];
  return {
    id: row.id,
    carrier: row.carrier,
    trackingNumber: row.trackingNumber,
    shippedAt: row.shippedAt.toISOString(),
    estimatedDelivery: { earliest: estimate.earliest, latest: estimate.latest },
    status: events.at(-1)?.kind ?? "LABEL_CREATED",
    items: lines.map((l) => ({
      title: order.items.find((i) => i.id === l.orderItemId)?.title ?? "A book",
      quantity: l.quantity,
    })),
    events,
  };
}
