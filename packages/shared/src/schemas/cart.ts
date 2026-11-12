import { z } from "zod";

import { centsSchema, idSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * ★ Privacy promise (Datenschutzerklärung): a guest cart unused this long is deleted
 * (the API's daily maintenance job), and its cookie expires after the same time.
 */
export const GUEST_CART_RETENTION_DAYS = 30;

/** Sanity cap per line; the server also caps by stock. */
export const MAX_CART_LINE_QUANTITY = 99;

const quantitySchema = z.number().int().min(1).max(MAX_CART_LINE_QUANTITY);

export const cartItemSchema = z.object({
  id: idSchema,
  product: productSummarySchema,
  quantity: quantitySchema,
  /** Current price, recomputed by the server on every read. */
  unitPriceCents: centsSchema,
  lineTotalCents: centsSchema,
  /**
   * Set when something changed since the book was added: it sold out, the quantity was
   * capped to the stock left, or the list price changed. The UI shows a warning.
   */
  notice: z.enum(["OUT_OF_STOCK", "QUANTITY_REDUCED", "PRICE_CHANGED"]).nullable(),
  /** With PRICE_CHANGED: the price when the book was added ("was 12,99 €, now 13,99 €"). */
  previousUnitPriceCents: centsSchema.nullable(),
});
export type CartItem = z.infer<typeof cartItemSchema>;

export const cartSchema = z.object({
  id: idSchema,
  items: z.array(cartItemSchema),
  itemCount: z.number().int().nonnegative(),
  subtotalCents: centsSchema,
});
export type Cart = z.infer<typeof cartSchema>;

/** The client never sends a price. */
export const addCartItemInputSchema = z.object({
  productId: idSchema,
  quantity: quantitySchema.default(1),
});
export type AddCartItemInput = z.infer<typeof addCartItemInputSchema>;

export const updateCartItemInputSchema = z.object({
  quantity: quantitySchema,
});
export type UpdateCartItemInput = z.infer<typeof updateCartItemInputSchema>;
