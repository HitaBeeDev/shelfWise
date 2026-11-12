/** An order line as reservation needs it. `productId` null: the book was deleted. */
export interface OrderedLine {
  productId: string | null;
  quantity: number;
}

/** A product row, locked (`FOR UPDATE`) inside the reservation's transaction. */
export interface LockedProduct {
  id: string;
  stock: number;
  isActive: boolean;
}

export type ReservationPlan =
  { ok: true; take: { productId: string; quantity: number }[] } | { ok: false; short: string[] };

/**
 * ★ Stock reservation at authorisation, all or nothing (CHECKLIST 14.2 / 14.3). Pure.
 *
 * Quantities are summed per book; every book must be active and have that many copies
 * left. One missing copy anywhere and nothing is taken: the plan lists the books that are
 * short (a deleted book counts as short). Books are listed in id order, the order their
 * rows are locked and updated in, so two reservations can never deadlock.
 */
export function planReservation(
  lines: readonly OrderedLine[],
  products: readonly LockedProduct[],
): ReservationPlan {
  const wanted = new Map<string, number>();
  let deleted = false;
  for (const { productId, quantity } of lines) {
    if (productId === null) deleted = true;
    else wanted.set(productId, (wanted.get(productId) ?? 0) + quantity);
  }
  const byId = new Map(products.map((p) => [p.id, p]));
  const short = [...wanted]
    .filter(([id, quantity]) => {
      const product = byId.get(id);
      return !product || !product.isActive || product.stock < quantity;
    })
    .map(([id]) => id)
    .sort();
  if (deleted || short.length > 0) return { ok: false, short };
  return {
    ok: true,
    take: [...wanted]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([productId, quantity]) => ({ productId, quantity })),
  };
}

/**
 * The copies an order took, per book, in id order: what goes back on the shelf when a
 * reservation is released (pure). Lines of deleted books (`productId` null) have nothing
 * to give back.
 */
export function reservedQuantities(
  lines: readonly OrderedLine[],
): { productId: string; quantity: number }[] {
  const byBook = new Map<string, number>();
  for (const { productId, quantity } of lines) {
    if (productId) byBook.set(productId, (byBook.get(productId) ?? 0) + quantity);
  }
  return [...byBook]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([productId, quantity]) => ({ productId, quantity }));
}
