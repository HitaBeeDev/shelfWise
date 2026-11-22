import { z } from "zod";

import { idSchema, timestampSchema } from "./common";
import { productSummarySchema } from "./product";

/**
 * ★ Wishlists (CHECKLIST 25.6): every account has a main list (the heart on a book card
 * saves there) and may add named ones. A book can be on several lists, each entry with
 * its own note. A list is private until its owner shares it: then anyone with the link
 * can see it (no account needed) until sharing is turned off, which kills the link.
 */
/** Books across all of an account's lists (each list entry counts). */
export const WISHLIST_MAX = 500;
export const WISHLISTS_MAX = 20;
export const WISHLIST_NAME_MAX = 60;
export const WISHLIST_NOTE_MAX = 300;

const nameSchema = z
  .string()
  .trim()
  .min(1, "Give the list a name")
  .max(WISHLIST_NAME_MAX, `Keep it under ${WISHLIST_NAME_MAX} characters`);
const noteSchema = z
  .string()
  .trim()
  .max(WISHLIST_NOTE_MAX, `Keep it under ${WISHLIST_NOTE_MAX} characters`);
/** The secret part of a shared list's link (random, URL-safe). */
export const shareTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{24,64}$/, "Not a share link");

export const wishlistItemSchema = z.object({
  addedAt: timestampSchema,
  note: z.string().nullable(),
  /** The edition as it is now: today's price and stock. */
  book: productSummarySchema,
});
export type WishlistItem = z.infer<typeof wishlistItemSchema>;

export const wishlistListSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  /** The main list: the heart saves here; it can be renamed but not deleted. */
  isDefault: z.boolean(),
  /** Set while the list is shared: the link is `/wishlists/<token>`. */
  shareToken: z.string().nullable(),
  /** Newest first. Withdrawn books are left out. */
  items: z.array(wishlistItemSchema),
});
export type WishlistList = z.infer<typeof wishlistListSchema>;

/** `GET /account/wishlists`: the main list first, then the others oldest first. */
export const wishlistsSchema = z.object({ lists: z.array(wishlistListSchema) });
export type Wishlists = z.infer<typeof wishlistsSchema>;

/** `POST /account/wishlist`: the heart, onto the main list; idempotent. */
export const wishlistAddInputSchema = z.object({ productId: idSchema });
export type WishlistAddInput = z.infer<typeof wishlistAddInputSchema>;

/** `POST /account/wishlists`. */
export const wishlistCreateInputSchema = z.object({ name: nameSchema });
export type WishlistCreateInput = z.infer<typeof wishlistCreateInputSchema>;

/** `PATCH /account/wishlists/:listId`: rename, share (new link) or stop sharing. */
export const wishlistUpdateInputSchema = z
  .object({ name: nameSchema.optional(), shared: z.boolean().optional() })
  .refine((v) => v.name !== undefined || v.shared !== undefined, "Nothing to change");
export type WishlistUpdateInput = z.infer<typeof wishlistUpdateInputSchema>;

/** `POST /account/wishlists/:listId/items`; idempotent (a note given replaces the old one). */
export const wishlistItemAddInputSchema = z.object({
  productId: idSchema,
  note: noteSchema.optional(),
});
export type WishlistItemAddInput = z.infer<typeof wishlistItemAddInputSchema>;

/** `PATCH /account/wishlists/:listId/items/:productId`: the note ("" clears it), or move. */
export const wishlistItemUpdateInputSchema = z
  .object({ note: noteSchema.optional(), moveTo: idSchema.optional() })
  .refine((v) => v.note !== undefined || v.moveTo !== undefined, "Nothing to change");
export type WishlistItemUpdateInput = z.infer<typeof wishlistItemUpdateInputSchema>;

/**
 * `GET /wishlists/shared/:token`: a shared list as anyone with the link sees it. Only
 * the owner's first name; notes are shown (the owner is told so when sharing).
 */
export const sharedWishlistSchema = z.object({
  name: z.string().min(1),
  owner: z.string().min(1),
  items: z.array(wishlistItemSchema),
});
export type SharedWishlist = z.infer<typeof sharedWishlistSchema>;
