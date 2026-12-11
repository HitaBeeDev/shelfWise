import type { WishlistList } from "@shelfwise/shared";

/** Each edition once, since a book can sit on several lists. */
export function savedBooks(lists: WishlistList[]) {
  const seen = new Set<string>();
  return lists
    .flatMap((list) => list.items)
    .toSorted((a, b) => b.addedAt.localeCompare(a.addedAt))
    .filter((item) => !seen.has(item.productId) && !!seen.add(item.productId));
}
