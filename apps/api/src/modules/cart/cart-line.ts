import type { CartItem } from "@shelfwise/shared";

export interface StoredLine {
  quantity: number;
  /** The unit price the shopper last saw, null when unknown. */
  seenPriceCents: number | null;
  quantityReduced: boolean;
}

export interface LiveProduct {
  priceCents: number;
  stock: number;
  isActive: boolean;
}

export interface PricedLine {
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  notice: CartItem["notice"];
  previousUnitPriceCents: number | null;
  /** Set when the stored line must change: the quantity lowered to the stock left. */
  store: { quantity: number; quantityReduced: true } | null;
}

/**
 * ★ One cart line, priced now (CHECKLIST 13: prices always recomputed server-side). Pure.
 *
 * - The price is always the product's current one; the client never sends a price.
 * - Sold out or deactivated: OUT_OF_STOCK, line total 0 (it stays so the shopper sees why).
 * - More in the cart than in stock: the quantity is lowered (and stored), QUANTITY_REDUCED
 *   until the shopper changes the line.
 * - A different price than the shopper last saw: PRICE_CHANGED, with the old price.
 *
 * One notice per line, the most urgent first.
 */
export function priceLine(line: StoredLine, product: LiveProduct): PricedLine {
  const unitPriceCents = product.priceCents;
  if (!product.isActive || product.stock <= 0) {
    return {
      quantity: line.quantity,
      unitPriceCents,
      lineTotalCents: 0,
      notice: "OUT_OF_STOCK",
      previousUnitPriceCents: null,
      store: null,
    };
  }
  const tooMany = line.quantity > product.stock;
  const quantity = tooMany ? product.stock : line.quantity;
  const priceChanged = line.seenPriceCents !== null && line.seenPriceCents !== unitPriceCents;
  const notice =
    tooMany || line.quantityReduced
      ? ("QUANTITY_REDUCED" as const)
      : priceChanged
        ? ("PRICE_CHANGED" as const)
        : null;
  return {
    quantity,
    unitPriceCents,
    lineTotalCents: unitPriceCents * quantity,
    notice,
    previousUnitPriceCents: notice === "PRICE_CHANGED" ? line.seenPriceCents : null,
    store: tooMany ? { quantity, quantityReduced: true } : null,
  };
}

/**
 * ★ A saved-for-later line (CHECKLIST 25.7), priced now. Pure. Nothing is stored or
 * counted: the quantity is only shown lowered to the stock left (it goes back with that),
 * and a price different from the one when it was saved is reported.
 */
export function priceSavedLine(
  line: Pick<StoredLine, "quantity" | "seenPriceCents">,
  product: LiveProduct,
): {
  quantity: number;
  unitPriceCents: number;
  available: boolean;
  previousUnitPriceCents: number | null;
} {
  const available = product.isActive && product.stock > 0;
  return {
    quantity: available ? Math.min(line.quantity, product.stock) : line.quantity,
    unitPriceCents: product.priceCents,
    available,
    previousUnitPriceCents:
      line.seenPriceCents !== null && line.seenPriceCents !== product.priceCents
        ? line.seenPriceCents
        : null,
  };
}
