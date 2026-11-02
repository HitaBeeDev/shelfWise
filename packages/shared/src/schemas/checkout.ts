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
  STANDARD: { cents: 395, freeFromCents: 2500, days: "2–4 working days" },
  EXPRESS: { cents: 795, freeFromCents: null, days: "next working day" },
} as const satisfies Record<
  ShippingMethod,
  { cents: number; freeFromCents: number | null; days: string }
>;

export function shippingCentsFor(subtotalCents: number, method: ShippingMethod): number {
  const rate = SHIPPING[method];
  return rate.freeFromCents !== null && subtotalCents >= rate.freeFromCents ? 0 : rate.cents;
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

export const checkoutResponseSchema = z.object({
  orderId: idSchema,
  orderNumber: z.string().min(1),
  totals: orderTotalsSchema,
  /** Stripe PaymentIntent client secret for the Payment Element. */
  clientSecret: z.string().min(1),
});
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;
