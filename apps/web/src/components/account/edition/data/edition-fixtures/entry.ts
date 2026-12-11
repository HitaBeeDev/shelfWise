import type { ProductSummary, ShelfEntry } from "@shelfwise/shared";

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
