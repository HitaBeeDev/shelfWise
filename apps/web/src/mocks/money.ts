import {
  BOOK_VAT_RATE_BPS,
  type OrderTotals,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

/** Shipping comes from the shared rule, the same one the checkout UI shows. */
export function shippingCents(subtotalCents: number, method: ShippingMethod): number {
  return shippingCentsFor(subtotalCents, method);
}

/** VAT already contained in a gross amount: gross × 7 / 107, rounded to the cent. */
export function vatFromGross(grossCents: number): number {
  return Math.round((grossCents * BOOK_VAT_RATE_BPS) / (10_000 + BOOK_VAT_RATE_BPS));
}

export function orderTotals(subtotalCents: number, method: ShippingMethod): OrderTotals {
  const shipping = shippingCents(subtotalCents, method);
  const total = subtotalCents + shipping;
  return {
    subtotalCents,
    shippingCents: shipping,
    vatCents: vatFromGross(total),
    totalCents: total,
  };
}
