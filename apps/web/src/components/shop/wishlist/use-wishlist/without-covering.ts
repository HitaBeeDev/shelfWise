import type { WishlistList } from "@shelfwise/shared";

import { covers } from "@/lib/wishlist/covers";

/** A list with every entry standing for this edition taken off (what the heart does). */
export const withoutCovering = (list: WishlistList, productId: string): WishlistList => ({
  ...list,
  items: list.items.filter((item) => !covers(item, productId)),
});
