import { z } from "zod";

import { addressSchema } from "./address";
import { centsSchema, emailSchema, idSchema } from "./common";

/** Books are taxed at 7% in Germany, in basis points (DECISIONS D6). */
export const BOOK_VAT_RATE_BPS = 700;

export const shippingMethodSchema = z.enum(["STANDARD", "EXPRESS"]);
export type ShippingMethod = z.infer<typeof shippingMethodSchema>;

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
