import type { WishlistItem, WishlistList } from "@shelfwise/shared";

/**
 * Whether a wishlist entry stands for this edition (CHECKLIST 25.6): it is the saved
 * edition, or the entry is "any format" and this is one of the title's formats.
 */
export function covers(item: Pick<WishlistItem, "productId" | "formats">, productId: string) {
  return item.productId === productId || item.formats.some((f) => f.id === productId);
}

/** The first entry, on any list (main list first), that stands for this edition. */
export function entryFor(
  lists: readonly WishlistList[],
  productId: string,
): { list: WishlistList; item: WishlistItem } | null {
  for (const list of lists) {
    const item = list.items.find((i) => covers(i, productId));
    if (item) return { list, item };
  }
  return null;
}

/** "Any format · Paperback 10,00 € · Hardcover 20,00 €"-style list of the other formats. */
export function otherFormats(item: Pick<WishlistItem, "book" | "formats">) {
  return item.formats.filter((f) => f.id !== item.book.id);
}
