import { z } from "zod";

import { addressSchema } from "./address";
import { centsSchema, emailSchema, idSchema } from "./common";

/** Books are taxed at 7% in Germany, in basis points (DECISIONS D6). */
export const BOOK_VAT_RATE_BPS = 700;

export const shippingMethodSchema = z.enum(["STANDARD", "EXPRESS"]);
export type ShippingMethod = z.infer<typeof shippingMethodSchema>;

/**
 * Shipping prices, gross cents. One rule for the API, the mock and the checkout UI (the UI
 * shows them before an order exists; the server still computes the real total).
 */
export const SHIPPING = {
  STANDARD: {
    cents: 395,
    freeFromCents: 2500,
    days: "2–4 working days",
    workingDays: { min: 2, max: 4 },
  },
  EXPRESS: {
    cents: 795,
    freeFromCents: null,
    days: "next working day",
    workingDays: { min: 1, max: 1 },
  },
} as const satisfies Record<
  ShippingMethod,
  {
    cents: number;
    freeFromCents: number | null;
    /** Shown in checkout and on /prices; `workingDays` is the same rule as numbers. */
    days: string;
    /** Working days from dispatch to arrival (see `deliveryEstimate`). */
    workingDays: { min: number; max: number };
  }
>;

export function shippingCentsFor(subtotalCents: number, method: ShippingMethod): number {
  const rate = SHIPPING[method];
  return rate.freeFromCents !== null && subtotalCents >= rate.freeFromCents ? 0 : rate.cents;
}

/**
 * ★ How far a cart's subtotal is from free standard shipping (CHECKLIST 25.7), by the same
 * rule as `shippingCentsFor`: free from the threshold on, so `remainingCents` is 0 there.
 * `percent` is rounded down, so it says 100 only once shipping really is free.
 */
export function freeShippingProgress(subtotalCents: number): {
  thresholdCents: number;
  remainingCents: number;
  reached: boolean;
  percent: number;
} {
  const thresholdCents = SHIPPING.STANDARD.freeFromCents;
  const remainingCents = Math.max(0, thresholdCents - subtotalCents);
  return {
    thresholdCents,
    remainingCents,
    reached: remainingCents === 0,
    percent: Math.min(100, Math.floor((Math.max(0, subtotalCents) * 100) / thresholdCents)),
  };
}

/** Where we ship. Same rates for all three. */
export const SHIPPING_COUNTRIES = [
  { code: "DE", name: "Germany" },
  { code: "AT", name: "Austria" },
  { code: "CH", name: "Switzerland" },
] as const;

/** No prices or totals: the server computes them from the cart. */
export const checkoutInputSchema = z.object({
  email: emailSchema,
  shippingAddress: addressSchema,
  /**
   * A separate billing address (CHECKLIST 25.7), e.g. a gift sent to someone else. Null or
   * left out: the shipping address is the billing address. Same rules (DE, AT, CH).
   */
  billingAddress: addressSchema.nullable().optional(),
  shippingMethod: shippingMethodSchema,
});
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

export const orderTotalsSchema = z.object({
  subtotalCents: centsSchema,
  shippingCents: centsSchema,
  /** The VAT already included in the gross total, not added on top. */
  vatCents: centsSchema,
  totalCents: centsSchema,
});
export type OrderTotals = z.infer<typeof orderTotalsSchema>;

/**
 * ★ The one VAT rule: the VAT already contained in a gross amount, gross × 7 / 107,
 * rounded to the cent. Prices are gross by law (DECISIONS D2/D6), so VAT is extracted,
 * never added, and never changes the price. Every caller (API checkout, checkout summary,
 * mock, seed) goes through this, via `orderTotals()`; a test fails if another formula
 * appears. Integer cents only: anything else is a bug upstream.
 */
export function vatFromGross(grossCents: number, rateBps: number = BOOK_VAT_RATE_BPS): number {
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) {
    throw new RangeError(`Gross amount must be whole, non-negative cents: ${grossCents}`);
  }
  return Math.round((grossCents * rateBps) / (10_000 + rateBps));
}

/**
 * Totals of an order from its gross subtotal and shipping method. The one rule used by
 * the checkout summary (before the order exists), the mock and the API. Shipping on
 * books follows the books' 7% rate, so VAT is taken from the whole total.
 */
export function orderTotals(subtotalCents: number, method: ShippingMethod): OrderTotals {
  const shippingCents = shippingCentsFor(subtotalCents, method);
  const totalCents = subtotalCents + shippingCents;
  return { subtotalCents, shippingCents, vatCents: vatFromGross(totalCents), totalCents };
}

export const checkoutResponseSchema = z.object({
  orderId: idSchema,
  orderNumber: z.string().min(1),
  totals: orderTotalsSchema,
  /** Stripe PaymentIntent client secret for the Payment Element. */
  clientSecret: z.string().min(1),
});
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;
