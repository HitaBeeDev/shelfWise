import type { WishlistItem } from "@shelfwise/shared";

/**
 * Whether a wishlist entry stands for this edition: it is the saved
 * edition, or the entry is "any format" and this is one of the title's formats.
 */
export function covers(item: Pick<WishlistItem, "productId" | "formats">, productId: string) {
  return item.productId === productId || item.formats.some((f) => f.id === productId);
}
