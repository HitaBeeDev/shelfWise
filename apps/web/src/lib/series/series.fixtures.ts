import type { ProductSummary, SeriesVolume } from "@shelfwise/shared";

export const book = (id: string, language: "en" | "de", stock = 1) =>
  ({ id, language, stock, priceCents: 1000 }) as ProductSummary;

export const volume = (
  position: number,
  books: ProductSummary[],
  readingPosition: number | null = null,
): SeriesVolume => ({
  workId: `w${position}`,
  title: `V${position}`,
  position,
  readingPosition,
  books,
});
