import { z } from "zod";

import { idSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * ★ The wishlist (CHECKLIST 25.6, the core): one list per account, per edition, newest
 * first. Named lists, notes and sharing come later.
 */
export const WISHLIST_MAX = 500;

export const wishlistItemSchema = z.object({
  addedAt: timestampSchema,
  /** The edition as it is now: today's price and stock. */
  book: productSummarySchema,
});
export type WishlistItem = z.infer<typeof wishlistItemSchema>;

/** `GET /account/wishlist`. Withdrawn books are left out. */
export const wishlistSchema = z.object({
  items: z.array(wishlistItemSchema),
});
export type Wishlist = z.infer<typeof wishlistSchema>;

/** `POST /account/wishlist`: add one edition; idempotent. */
export const wishlistAddInputSchema = z.object({ productId: idSchema });
export type WishlistAddInput = z.infer<typeof wishlistAddInputSchema>;
