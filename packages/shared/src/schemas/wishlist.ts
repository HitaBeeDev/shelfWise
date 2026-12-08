import { z } from "zod";

import { idSchema, timestampSchema } from "./common";
import { editionRefSchema, productSummarySchema } from "./product";

/**
 * Every account has a main list (the heart saves there) and may add named ones. A shared
 * list is visible to anyone with the link until sharing is turned off, which kills it.
 */

/** Across all of an account's lists; each list entry counts. */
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
export const shareTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{24,64}$/, "Not a share link");

/**
 * Saved as this edition or as the title in any format (same language). Any-format entries
 * resolve to the best format available now: in stock first, then cheapest. `productId` is
 * always the edition that was saved.
 */
export const wishlistItemSchema = z.object({
  productId: idSchema,
  addedAt: timestampSchema,
  note: z.string().nullable(),
  anyFormat: z.boolean(),
  /** With today's price and stock. */
  book: productSummarySchema,
  /** Any-format entries only, best first. */
  formats: z.array(editionRefSchema),
});
export type WishlistItem = z.infer<typeof wishlistItemSchema>;

export const wishlistListSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  /** The main list can be renamed but not deleted. */
  isDefault: z.boolean(),
  /** Set while shared. */
  shareToken: z.string().nullable(),
  /** Restock and price-change emails. Off by default. */
  notify: z.boolean(),
  /** Newest first, without withdrawn books. */
  items: z.array(wishlistItemSchema),
});
export type WishlistList = z.infer<typeof wishlistListSchema>;

/** The main list first, then the others oldest first. */
export const wishlistsSchema = z.object({ lists: z.array(wishlistListSchema) });
export type Wishlists = z.infer<typeof wishlistsSchema>;

/**
 * Adds to the main list; idempotent.
 */
export const wishlistAddInputSchema = z.object({
  productId: idSchema,
  anyFormat: z.boolean().optional(),
});
export type WishlistAddInput = z.infer<typeof wishlistAddInputSchema>;

export const wishlistCreateInputSchema = z.object({ name: nameSchema });
export type WishlistCreateInput = z.infer<typeof wishlistCreateInputSchema>;

/** Sharing again creates a new link. */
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

/** Idempotent; a given note replaces the old one. */
export const wishlistItemAddInputSchema = z.object({
  productId: idSchema,
  note: noteSchema.optional(),
  anyFormat: z.boolean().optional(),
});
export type WishlistItemAddInput = z.infer<typeof wishlistItemAddInputSchema>;

/**
 * An empty note clears it.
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
 * Only the owner's first name. Notes are shown, and the owner is told so when sharing.
 */
export const sharedWishlistSchema = z.object({
  name: z.string().min(1),
  owner: z.string().min(1),
  items: z.array(wishlistItemSchema),
});
export type SharedWishlist = z.infer<typeof sharedWishlistSchema>;

// Gift claims on shared lists

export const GIFT_BUYER_NAME_MAX = 40;

/**
 * "Already bought" marks. The owner never sees them, including on their own shared page,
 * so the surprise holds.
 */
export const giftClaimSchema = z.object({
  productId: idSchema,
  claimedAt: timestampSchema,
  buyerName: z.string().nullable(),
});
export type GiftClaim = z.infer<typeof giftClaimSchema>;

/** `hidden` means the owner is asking, so no claims are shown. */
export const giftClaimsSchema = z.object({
  hidden: z.boolean(),
  claims: z.array(giftClaimSchema),
});
export type GiftClaims = z.infer<typeof giftClaimsSchema>;

export const giftClaimInputSchema = z.object({
  productId: idSchema,
  buyerName: z
    .string()
    .trim()
    .max(GIFT_BUYER_NAME_MAX, `Keep it under ${GIFT_BUYER_NAME_MAX} characters`)
    .optional(),
});
export type GiftClaimInput = z.infer<typeof giftClaimInputSchema>;

/** Kept in the buyer's browser so they can take their claim back. */
export const giftClaimTokenSchema = z.object({
  claimToken: z.string().regex(/^[A-Za-z0-9_-]{24,64}$/, "Not a claim token"),
});
export type GiftClaimToken = z.infer<typeof giftClaimTokenSchema>;
