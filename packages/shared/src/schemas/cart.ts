import { z } from "zod";

import { centsSchema, idSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * Promised in the privacy policy: unused guest carts are deleted after this, and the cookie
 * expires with them.
 */
export const GUEST_CART_RETENTION_DAYS = 30;

/** Sanity cap per line; the server also caps by stock. */
export const MAX_CART_LINE_QUANTITY = 99;

const quantitySchema = z.number().int().min(1).max(MAX_CART_LINE_QUANTITY);

/** The database checks this too. */
export const GIFT_MESSAGE_MAX_LENGTH = 300;

/**
 * Applies to every copy on the line. No price on purpose: wrapping is free, so totals and
 * VAT never change.
 */
export const giftOptionsSchema = z.object({
  /** Null means wrapped without a card. */
  message: z
    .string()
    .max(GIFT_MESSAGE_MAX_LENGTH, `Keep the message under ${GIFT_MESSAGE_MAX_LENGTH} characters`)
    // Line breaks are fine on a card; other control characters are not.
    // eslint-disable-next-line no-control-regex -- matching them is the point
    .regex(/^[^\u0000-\u0009\u000B-\u001F\u007F]*$/, "Remove the special characters")
    .nullable(),
});
export type GiftOptions = z.infer<typeof giftOptionsSchema>;

export const normalizeGiftMessage = (message: string | null): string | null =>
  message?.trim() || null;

export const cartItemSchema = z.object({
  id: idSchema,
  product: productSummarySchema,
  quantity: quantitySchema,
  /** Recomputed by the server on every read. */
  unitPriceCents: centsSchema,
  lineTotalCents: centsSchema,
  /** Something changed since the book was added. */
  notice: z.enum(["OUT_OF_STOCK", "QUANTITY_REDUCED", "PRICE_CHANGED"]).nullable(),
  /** Set with PRICE_CHANGED. */
  previousUnitPriceCents: centsSchema.nullable(),
  gift: giftOptionsSchema.nullable(),
});
export type CartItem = z.infer<typeof cartItemSchema>;

/**
 * Kept with the cart but not counted or checked out. Lives on the same cart, so guests
 * have it and it merges on sign-in.
 */
export const savedCartItemSchema = z.object({
  id: idSchema,
  product: productSummarySchema,
  /** Lowered to the remaining stock when it goes back. */
  quantity: quantitySchema,
  unitPriceCents: centsSchema,
  available: z.boolean(),
  /** Set when the publisher changed the price since it was saved. */
  previousUnitPriceCents: centsSchema.nullable(),
  savedAt: timestampSchema,
  gift: giftOptionsSchema.nullable(),
});
export type SavedCartItem = z.infer<typeof savedCartItemSchema>;

export const cartSchema = z.object({
  id: idSchema,
  items: z.array(cartItemSchema),
  itemCount: z.number().int().nonnegative(),
  subtotalCents: centsSchema,
  /** Newest first. Defaults to [] so a website ahead of the API still reads the cart. */
  saved: z.array(savedCartItemSchema).default([]),
});
export type Cart = z.infer<typeof cartSchema>;

/** The client never sends a price. */
export const addCartItemInputSchema = z.object({
  productId: idSchema,
  quantity: quantitySchema.default(1),
  /** Omitted: a line already in the cart keeps its gift options. */
  gift: giftOptionsSchema.nullable().optional(),
});
export type AddCartItemInput = z.infer<typeof addCartItemInputSchema>;

/**
 * `savedForLater: false` moves a line back into the cart (409 while it's sold out).
 */
export const updateCartItemInputSchema = z
  .object({
    quantity: quantitySchema.optional(),
    gift: giftOptionsSchema.nullable().optional(),
    savedForLater: z.boolean().optional(),
  })
  .refine(
    (v) => v.quantity !== undefined || v.gift !== undefined || v.savedForLater !== undefined,
    "Nothing to change",
  );
export type UpdateCartItemInput = z.infer<typeof updateCartItemInputSchema>;
