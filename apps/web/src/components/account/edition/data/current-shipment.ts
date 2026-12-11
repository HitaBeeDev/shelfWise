import type { Shipment } from "@shelfwise/shared";

export function currentShipment(shipments: Shipment[]): Shipment | undefined {
  const latest = shipments.toSorted((a, b) => b.shippedAt.localeCompare(a.shippedAt));
  return latest.find((s) => s.status !== "DELIVERED") ?? latest[0];
}
