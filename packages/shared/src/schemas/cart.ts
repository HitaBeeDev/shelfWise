import { z } from "zod";

import { centsSchema, idSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * ★ Privacy promise (Datenschutzerklärung): a guest cart unused this long is deleted
 * (the API's daily maintenance job), and its cookie expires after the same time.
 */
export const GUEST_CART_RETENTION_DAYS = 30;

/** Sanity cap per line; the server also caps by stock. */
export const MAX_CART_LINE_QUANTITY = 99;

const quantitySchema = z.number().int().min(1).max(MAX_CART_LINE_QUANTITY);

/** Longest gift card message (CHECKLIST 25.1 gift options). The database checks it too. */
export const GIFT_MESSAGE_MAX_LENGTH = 300;

/**
 * ★ Gift options of a cart or order line: every copy on the line is gift-wrapped (free),
 * with an optional message printed on a card. Null on the line: not a gift. No price
 * field on purpose: wrapping is free, so the totals and the 7% VAT rule never change.
 */
export const giftOptionsSchema = z.object({
  /** Null: wrapped, no card. Trimmed by the server; an empty message is stored as null. */
  message: z
    .string()
    .max(GIFT_MESSAGE_MAX_LENGTH, `Keep the message under ${GIFT_MESSAGE_MAX_LENGTH} characters`)
    // Line breaks are fine on a card; other control characters are not.
    // eslint-disable-next-line no-control-regex -- matching them is the point
    .regex(/^[^\u0000-\u0009\u000B-\u001F\u007F]*$/, "Remove the special characters")
    .nullable(),
});
export type GiftOptions = z.infer<typeof giftOptionsSchema>;

/** The stored form of a message: trimmed, and null when nothing is left. */
export const normalizeGiftMessage = (message: string | null): string | null =>
  message?.trim() || null;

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
  /** Null: not a gift. */
  gift: giftOptionsSchema.nullable(),
});
export type CartItem = z.infer<typeof cartItemSchema>;

/**
 * ★ "Save for later" (CHECKLIST 25.7): a book kept with the cart but out of it: not
 * counted, not checked out. Guests have it too (it lives on the same cart, merged on
 * sign-in). Moving it back is `PATCH /cart/items/:id { savedForLater: false }`.
 */
export const savedCartItemSchema = z.object({
  id: idSchema,
  product: productSummarySchema,
  /** The quantity it goes back with (lowered to the stock left then). */
  quantity: quantitySchema,
  /** Current price. */
  unitPriceCents: centsSchema,
  /** In stock and sold: it can go back to the cart now. */
  available: z.boolean(),
  /** The price when it was saved, when the publisher has changed it since; else null. */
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
  /** Saved for later, newest first. Defaults to [] so a website ahead of the API still reads the cart. */
  saved: z.array(savedCartItemSchema).default([]),
});
export type Cart = z.infer<typeof cartSchema>;

/** The client never sends a price. */
export const addCartItemInputSchema = z.object({
  productId: idSchema,
  quantity: quantitySchema.default(1),
  /**
   * Set the line's gift options as well (null: not a gift). Left out: a line already in
   * the cart keeps the ones it has.
   */
  gift: giftOptionsSchema.nullable().optional(),
});
export type AddCartItemInput = z.infer<typeof addCartItemInputSchema>;

/**
 * Change the quantity, the gift options, or move the line: `savedForLater: true` takes
 * it out of the cart below it, `false` puts it back (409 while it's sold out).
 */
export const updateCartItemInputSchema = z
  .object({
    quantity: quantitySchema.optional(),
    /** Null: no longer a gift. */
    gift: giftOptionsSchema.nullable().optional(),
    savedForLater: z.boolean().optional(),
  })
  .refine(
    (v) => v.quantity !== undefined || v.gift !== undefined || v.savedForLater !== undefined,
    "Nothing to change",
  );
export type UpdateCartItemInput = z.infer<typeof updateCartItemInputSchema>;
