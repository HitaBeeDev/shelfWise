import type { WishlistItem, WishlistList } from "@shelfwise/shared";

/** The shop's one easing (`ease-page`), for the animations written in script. */
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Whether the reader asked for less motion (read at the moment of an interaction). */
export const reducedMotion = () =>
  typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The orders a list can be read in: each one works on data every entry already has. */
export const SORTS = ["recent", "title", "price"] as const;
export type Sort = (typeof SORTS)[number];

export type View = "grid" | "list";

/**
 * How the gallery sets a list, by how many books it holds: one or two are featured
 * side by side (a large cover beside its words), three or four make a spacious gallery,
 * five or more the compact collection grid. The list view is the reader's own choice
 * and is never changed by this.
 */
export type Composition = "feature" | "gallery" | "compact";
export const compositionFor = (count: number): Composition =>
  count <= 2 ? "feature" : count <= 4 ? "gallery" : "compact";

const collator = (lang: string) => new Intl.Collator(lang, { sensitivity: "base", numeric: true });

/**
 * A list's books in the chosen order, as a new array (the cached list is never touched).
 * Recently saved: newest first. Title: by the reader's language. Price: lowest first.
 * Ties keep the newest first, so the order never jumps between equal books.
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

/** The books on a list that can go in the cart now: in stock. */
export const inStock = (list: Pick<WishlistList, "items">) =>
  list.items.filter((item) => item.book.stock > 0).map((item) => item.book);

/** "Private" or "Shared": a list is shared only while it has a link. */
export const isShared = (list: Pick<WishlistList, "shareToken">) => list.shareToken !== null;
