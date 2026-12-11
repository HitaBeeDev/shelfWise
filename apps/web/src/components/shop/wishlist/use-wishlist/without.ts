import type { WishlistList } from "@shelfwise/shared";

export const without = (list: WishlistList, productId: string): WishlistList => ({
  ...list,
  items: list.items.filter((item) => item.productId !== productId),
});
