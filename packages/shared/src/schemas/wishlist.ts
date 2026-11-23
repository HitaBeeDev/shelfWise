import { z } from "zod";

import { idSchema, timestampSchema } from "./common";
import { editionRefSchema, productSummarySchema } from "./product";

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

/**
 * One entry (CHECKLIST 25.6). Saved either as **this edition** or as the title in **any
 * format** (paperback or hardcover, in the saved edition's language). An any-format entry
 * shows, and puts in the cart, the best format available now: in stock first, then the
 * cheapest. `productId` is always the edition that was saved (the entry's id in routes).
 */
export const wishlistItemSchema = z.object({
  productId: idSchema,
  addedAt: timestampSchema,
  note: z.string().nullable(),
  anyFormat: z.boolean(),
  /** The edition to show and buy, as it is now: today's price and stock. */
  book: productSummarySchema,
  /** Any format: every format of the title in that language, best first; [] otherwise. */
  formats: z.array(editionRefSchema),
});
export type WishlistItem = z.infer<typeof wishlistItemSchema>;

export const wishlistListSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  /** The main list: the heart saves here; it can be renamed but not deleted. */
  isDefault: z.boolean(),
  /** Set while the list is shared: the link is `/wishlists/<token>`. */
  shareToken: z.string().nullable(),
  /**
   * Email the owner when a book on this list is back in stock or its list price changes
   * (CHECKLIST 25.6). Off by default; one email per restock or price change.
   */
  notify: z.boolean(),
  /** Newest first. Withdrawn books are left out. */
  items: z.array(wishlistItemSchema),
});
export type WishlistList = z.infer<typeof wishlistListSchema>;

/** `GET /account/wishlists`: the main list first, then the others oldest first. */
export const wishlistsSchema = z.object({ lists: z.array(wishlistListSchema) });
export type Wishlists = z.infer<typeof wishlistsSchema>;

/**
 * `POST /account/wishlist`: the heart (or the book page's "Save"), onto the main list;
 * idempotent. `anyFormat`: save the title in any format instead of this edition.
 */
export const wishlistAddInputSchema = z.object({
  productId: idSchema,
  anyFormat: z.boolean().optional(),
});
export type WishlistAddInput = z.infer<typeof wishlistAddInputSchema>;

/** `POST /account/wishlists`. */
export const wishlistCreateInputSchema = z.object({ name: nameSchema });
export type WishlistCreateInput = z.infer<typeof wishlistCreateInputSchema>;

/** `PATCH /account/wishlists/:listId`: rename, share (new link) or stop, restock emails. */
export const wishlistUpdateInputSchema = z
  .object({
    name: nameSchema.optional(),
    shared: z.boolean().optional(),
    notify: z.boolean().optional(),
  })
  .refine(
    (v) => v.name !== undefined || v.shared !== undefined || v.notify !== undefined,
    "Nothing to change",
  );
export type WishlistUpdateInput = z.infer<typeof wishlistUpdateInputSchema>;

/** `POST /account/wishlists/:listId/items`; idempotent (a note given replaces the old one). */
export const wishlistItemAddInputSchema = z.object({
  productId: idSchema,
  note: noteSchema.optional(),
  anyFormat: z.boolean().optional(),
});
export type WishlistItemAddInput = z.infer<typeof wishlistItemAddInputSchema>;

/**
 * `PATCH /account/wishlists/:listId/items/:productId`: the note ("" clears it), this
 * edition vs any format, or move to another list.
 */
export const wishlistItemUpdateInputSchema = z
  .object({
    note: noteSchema.optional(),
    anyFormat: z.boolean().optional(),
    moveTo: idSchema.optional(),
  })
  .refine(
    (v) => v.note !== undefined || v.anyFormat !== undefined || v.moveTo !== undefined,
    "Nothing to change",
  );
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

/* ── Gift claims on shared lists (CHECKLIST 25.6) ───────────────────────────── */

export const GIFT_BUYER_NAME_MAX = 40;

/**
 * "Already bought" on a shared list: buyers mark a book so others don't buy it twice.
 * The owner never sees claims (their screens leave them out, and the shared page hides
 * them when the owner is signed in), so the surprise holds.
 */
export const giftClaimSchema = z.object({
  /** The entry (its saved edition). */
  productId: idSchema,
  claimedAt: timestampSchema,
  /** As the buyer typed it, for other buyers; null when they gave none. */
  buyerName: z.string().nullable(),
});
export type GiftClaim = z.infer<typeof giftClaimSchema>;

/** `GET /wishlists/shared/:token/claims`. `hidden`: the owner is asking; no claims shown. */
export const giftClaimsSchema = z.object({
  hidden: z.boolean(),
  claims: z.array(giftClaimSchema),
});
export type GiftClaims = z.infer<typeof giftClaimsSchema>;

/** `POST /wishlists/shared/:token/claims`. */
export const giftClaimInputSchema = z.object({
  productId: idSchema,
  buyerName: z
    .string()
    .trim()
    .max(GIFT_BUYER_NAME_MAX, `Keep it under ${GIFT_BUYER_NAME_MAX} characters`)
    .optional(),
});
export type GiftClaimInput = z.infer<typeof giftClaimInputSchema>;

/** The secret that lets this buyer take their claim back (kept in their browser). */
export const giftClaimTokenSchema = z.object({
  claimToken: z.string().regex(/^[A-Za-z0-9_-]{24,64}$/, "Not a claim token"),
});
export type GiftClaimToken = z.infer<typeof giftClaimTokenSchema>;
