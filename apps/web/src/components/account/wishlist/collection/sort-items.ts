import type { WishlistItem } from "@shelfwise/shared";

import { collator } from "./collator";

export const SORTS = ["recent", "title", "price"] as const;

export type Sort = (typeof SORTS)[number];

/**
 * Returns a new array so the cached list is never touched. Ties keep the newest first, so
 * equal books never jump.
 */
export function sortItems(items: readonly WishlistItem[], sort: Sort, lang = "en"): WishlistItem[] {
  const newest = (a: WishlistItem, b: WishlistItem) => b.addedAt.localeCompare(a.addedAt);
  if (sort === "title") {
    const c = collator(lang);
    return items.toSorted((a, b) => c.compare(a.book.title, b.book.title) || newest(a, b));
  }
  if (sort === "price") {
    return items.toSorted((a, b) => a.book.priceCents - b.book.priceCents || newest(a, b));
  }
  return items.toSorted(newest);
}
