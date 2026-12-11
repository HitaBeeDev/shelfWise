import type { WishlistList } from "@shelfwise/shared";

export const inStock = (list: Pick<WishlistList, "items">) =>
  list.items.filter((item) => item.book.stock > 0).map((item) => item.book);
