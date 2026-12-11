import type { ProductSummary, WishlistList } from "@shelfwise/shared";

export const item = (b: ProductSummary, addedAt: string) =>
  ({ productId: b.id, addedAt, book: b }) as WishlistList["items"][number];
