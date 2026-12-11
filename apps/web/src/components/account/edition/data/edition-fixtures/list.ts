import type { WishlistList } from "@shelfwise/shared";

export const list = (items: WishlistList["items"]) => ({ items }) as WishlistList;
