/**
 * ★ After payment, the cart loses exactly what was bought (CHECKLIST 13). Pure.
 *
 * Each order line's quantity is subtracted from the cart line for the same book; a line
 * that reaches 0 is removed. Everything else stays: books added in another tab while
 * paying, and extra copies added on top of what was ordered ("bought 2, now 3 in the
 * cart" leaves 1). Order lines whose book is gone (`productId` null) or no longer in the
 * cart change nothing.
 */
export interface CartLineQuantity {
  id: string;
  productId: string;
  quantity: number;
}

export interface PurchasedLine {
  productId: string | null;
  quantity: number;
}

export interface Removal {
  /** Lines to lower, with their new quantity. */
  lower: { id: string; quantity: number }[];
  /** Lines to delete: everything in them was bought. */
  remove: string[];
}

export function removePurchased(
  cart: readonly CartLineQuantity[],
  purchased: readonly PurchasedLine[],
): Removal {
  const bought = new Map<string, number>();
  for (const { productId, quantity } of purchased) {
    if (productId) bought.set(productId, (bought.get(productId) ?? 0) + quantity);
  }
  const removal: Removal = { lower: [], remove: [] };
  for (const line of cart) {
    const quantity = bought.get(line.productId);
    if (quantity === undefined) continue;
    const left = line.quantity - quantity;
    if (left > 0) removal.lower.push({ id: line.id, quantity: left });
    else removal.remove.push(line.id);
  }
  return removal;
}
