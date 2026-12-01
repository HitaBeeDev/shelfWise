import type { AuthorSeries, ProductSummary } from "@shelfwise/shared";

export interface AuthorBookGroups {
  /** Each series with the author's books in it, in reading order. */
  series: { slug: string; name: string; books: ProductSummary[] }[];
  /** Everything else, in the API's order: newest first. */
  other: ProductSummary[];
}

/**
 * ★ An author's books as their page shows them (CHECKLIST §4.9): by series first, each in
 * reading order (every edition of a volume together), then the rest by year. Pure.
 */
export function groupAuthorBooks(
  books: readonly ProductSummary[],
  series: readonly AuthorSeries[],
): AuthorBookGroups {
  const inSeries = new Set(series.flatMap((s) => s.workIds));
  return {
    series: series
      .map((s) => ({
        slug: s.slug,
        name: s.name,
        books: s.workIds.flatMap((workId) => books.filter((b) => b.workId === workId)),
      }))
      .filter((s) => s.books.length > 0),
    other: books.filter((b) => !inSeries.has(b.workId)),
  };
}
