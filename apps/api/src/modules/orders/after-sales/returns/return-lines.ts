import { BadRequestException, ConflictException } from "@nestjs/common";
import type { returnInputSchema } from "@shelfwise/shared";
import type { z } from "zod";

import type { ReturnOrder } from "./return-orders.js";

export type ReturnInput = z.output<typeof returnInputSchema>;
export type ReturnedItem = { itemId: string; quantity: number };

/** How much of each order line earlier, not rejected, returns already took back. */
export function returnedSoFar(earlier: { items: unknown }[]): Map<string, number> {
  const returned = new Map<string, number>();
  for (const r of earlier) {
    for (const i of r.items as ReturnedItem[]) {
      returned.set(i.itemId, (returned.get(i.itemId) ?? 0) + i.quantity);
    }
  }
  return returned;
}

/** The chosen lines, never more than is still left to return. */
export function returnLines(order: ReturnOrder, input: ReturnInput, returned: Map<string, number>) {
  return input.items.map(({ itemId, quantity }) => {
    const line = order.items.find((l) => l.id === itemId);
    if (!line) throw new BadRequestException("A chosen book isn't on this order.");
    const left = line.quantity - (returned.get(itemId) ?? 0);
    if (quantity > left) {
      throw new ConflictException(
        left === 0
          ? `"${line.title}" was returned already.`
          : `Only ${left} of "${line.title}" can still be returned.`,
      );
    }
    return { itemId, title: line.title, quantity, unitPriceCents: line.unitPriceCents };
  });
}

/** Withdrawing from the whole order refunds standard shipping too (§ 357 (2) BGB). */
export function refundFor(
  order: ReturnOrder,
  input: ReturnInput,
  items: ReturnType<typeof returnLines>,
  returned: Map<string, number>,
): number {
  const everything = order.items.every(
    (l) =>
      (returned.get(l.id) ?? 0) + (items.find((i) => i.itemId === l.id)?.quantity ?? 0) >=
      l.quantity,
  );
  const books = items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0);
  const shipping = everything ? order.shippingCents - order.shippingDiscountCents : 0;
  return input.resolution === "REFUND"
    ? Math.min(books + shipping, order.totalCents - order.giftCardCents)
    : 0;
}
