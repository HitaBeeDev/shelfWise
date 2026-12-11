import type { Cart } from "@shelfwise/shared";

/**
 * No silent second copy: for "add all" buttons, the books already in
 * the cart (left out, the reader is told) and the ones to add. Saved-for-later books count
 * as not in the cart: adding them moves them back.
 */
export function splitAlreadyInCart<T extends { id: string }>(
  cart: Cart | null,
  products: readonly T[],
): { toAdd: T[]; already: T[] } {
  const inCart = new Set(cart?.items.map((i) => i.product.id) ?? []);
  return {
    toAdd: products.filter((p) => !inCart.has(p.id)),
    already: products.filter((p) => inCart.has(p.id)),
  };
}
