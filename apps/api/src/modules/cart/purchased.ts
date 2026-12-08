/**
 * The cart loses exactly what was bought: books added in another tab while paying stay,
 * and "bought 2, now 3 in the cart" leaves 1.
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
