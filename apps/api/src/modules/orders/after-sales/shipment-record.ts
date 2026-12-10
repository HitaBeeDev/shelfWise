import { ConflictException } from "@nestjs/common";

import { Prisma } from "../../../generated/prisma/client.js";
import { isUniqueViolation } from "../../../prisma/prisma-errors.js";

type Tx = Prisma.TransactionClient;

export interface ShipmentLine {
  orderItemId: string;
  quantity: number;
}

export function unshipped(
  lines: readonly { id: string; quantity: number }[],
  shipments: readonly { items: unknown }[],
): ShipmentLine[] {
  const sent = new Map<string, number>();
  for (const s of shipments) {
    for (const l of (s.items as ShipmentLine[]) ?? []) {
      sent.set(l.orderItemId, (sent.get(l.orderItemId) ?? 0) + l.quantity);
    }
  }
  return lines
    .map((l) => ({ orderItemId: l.id, quantity: l.quantity - (sent.get(l.id) ?? 0) }))
    .filter((l) => l.quantity > 0);
}

/**
 * Call under the order lock. A tracking number belongs to one parcel; reusing it is a 409.
 */
export async function recordShipment(
  tx: Tx,
  orderId: string,
  trackingNumber: string,
  itemIds: readonly string[] | undefined,
): Promise<{ shipmentId: string; complete: boolean }> {
  const [lines, shipments] = await Promise.all([
    tx.orderItem.findMany({ where: { orderId }, select: { id: true, quantity: true } }),
    tx.shipment.findMany({ where: { orderId }, select: { items: true } }),
  ]);
  const left = unshipped(lines, shipments);
  const parcel = itemIds ? left.filter((l) => itemIds.includes(l.orderItemId)) : left;
  if (parcel.length === 0 || (itemIds && parcel.length !== itemIds.length)) {
    throw new ConflictException("Those lines are shipped already, or aren't on this order.");
  }
  try {
    const shipment = await tx.shipment.create({
      data: { orderId, trackingNumber, items: parcel as unknown as Prisma.InputJsonValue },
      select: { id: true },
    });
    return { shipmentId: shipment.id, complete: parcel.length === left.length };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictException("That tracking number belongs to another parcel.");
    }
    throw error;
  }
}
