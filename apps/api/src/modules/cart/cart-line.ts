import type { CartItem } from "@shelfwise/shared";

export interface StoredLine {
  quantity: number;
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
  store: { quantity: number; quantityReduced: true } | null;
}

/**
 * Always the product's current price. Sold-out lines stay with a total of 0 so the shopper
 * sees why. One notice per line, the most urgent.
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
 * Nothing is stored or counted; the quantity is only shown lowered to the stock left.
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
