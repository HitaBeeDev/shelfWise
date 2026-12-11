import type { ProductSummary, ShelfEntry, WishlistList } from "@shelfwise/shared";

export const book = (id: string, extra: Partial<ProductSummary> = {}) =>
  ({
    id,
    workId: `work-${id}`,
    slug: id,
    title: `Title ${id}`,
    authorNames: "A",
    stock: 1,
    ...extra,
  }) as ProductSummary;

export const item = (b: ProductSummary, addedAt: string) =>
  ({ productId: b.id, addedAt, book: b }) as WishlistList["items"][number];

export const list = (items: WishlistList["items"]) => ({ items }) as WishlistList;

export const entry = (
  id: string,
  addedAt: string,
  b: ProductSummary | null,
  title = `Shelf ${id}`,
) =>
  ({
    id,
    addedAt,
    book: b,
    inShop: b !== null,
    title,
    author: "B",
    status: "READING",
  }) as ShelfEntry;
