import { BOOK_VAT_RATE_BPS, type OrderTotals, type ShippingMethod } from "@shelfwise/shared";

/** Mock shipping rules (the real ones come with Phase 14): standard is free from €25. */
export function shippingCents(subtotalCents: number, method: ShippingMethod): number {
  if (method === "EXPRESS") return 795;
  return subtotalCents >= 2500 ? 0 : 395;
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
