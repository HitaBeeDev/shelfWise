import type { WishlistItem, WishlistList } from "@shelfwise/shared";

import { covers } from "./covers";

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
