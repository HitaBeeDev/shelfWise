import type { ShelfEntry, WishlistList } from "@shelfwise/shared";

import { savedBooks } from "./saved-books";
import type { ShelfBook } from "./shelf-book.types";
import { workKey } from "./work-key";

/**
 * Each work once; the bookshelf entry wins because it says more about the reader than a
 * heart does.
 */
export function shelfBooks(lists: WishlistList[], entries: ShelfEntry[], max = 6): ShelfBook[] {
  const fromShelf: ShelfBook[] = entries.map((e) => ({
    key: e.book ? `w:${e.book.workId}` : `t:${workKey(e.title, e.author)}`,
    title: e.book?.title ?? e.title,
    authorNames: e.book?.authorNames ?? e.author,
    book: e.book,
    source: "shelf",
    status: e.status,
    addedAt: e.addedAt,
  }));
  const fromWishlist: ShelfBook[] = savedBooks(lists).map((item) => ({
    key: `w:${item.book.workId}`,
    title: item.book.title,
    authorNames: item.book.authorNames,
    book: item.book,
    source: "wishlist",
    status: null,
    addedAt: item.addedAt,
  }));
  const seen = new Set<string>();
  return [...fromShelf, ...fromWishlist]
    .filter((b) => !seen.has(b.key) && !!seen.add(b.key))
    .toSorted((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, max);
}
