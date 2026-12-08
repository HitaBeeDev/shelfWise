import type { WishlistItem, WishlistList } from "@shelfwise/shared";

export { EASE, reducedMotion } from "@/lib/motion";

export const SORTS = ["recent", "title", "price"] as const;
export type Sort = (typeof SORTS)[number];

export type View = "grid" | "list";

/**
 * One or two books are featured, three or four a gallery, five or more a compact grid.
 * Never overrides the reader's own list view.
 */
export type Composition = "feature" | "gallery" | "compact";
export const compositionFor = (count: number): Composition =>
  count <= 2 ? "feature" : count <= 4 ? "gallery" : "compact";

const collator = (lang: string) => new Intl.Collator(lang, { sensitivity: "base", numeric: true });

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

export const inStock = (list: Pick<WishlistList, "items">) =>
  list.items.filter((item) => item.book.stock > 0).map((item) => item.book);

export const isShared = (list: Pick<WishlistList, "shareToken">) => list.shareToken !== null;
