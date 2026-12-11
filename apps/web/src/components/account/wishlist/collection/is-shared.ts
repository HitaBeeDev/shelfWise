import type { WishlistList } from "@shelfwise/shared";

export const isShared = (list: Pick<WishlistList, "shareToken">) => list.shareToken !== null;
