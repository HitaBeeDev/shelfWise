import type { ProductSummary, SeriesDetail } from "@shelfwise/shared";

/** One work of the series as loaded, its editions already as summaries. */
export interface SeriesWorkRow {
  workId: string;
  title: string;
  position: number | null;
  readingPosition: number | null;
  covers: number[];
  books: ProductSummary[];
}

/** In stock first, then paperback before hardcover, then by language and id. */
const bookOrder = (a: ProductSummary, b: ProductSummary) =>
  Number(b.stock > 0) - Number(a.stock > 0) ||
  Number(a.format !== "PAPERBACK") - Number(b.format !== "PAPERBACK") ||
  a.language.localeCompare(b.language) ||
  a.id.localeCompare(b.id);

/**
 * ★ A series page from its works (CHECKLIST 25.5). Pure, for tests. A work with no
 * edition in the shop is left out, and its number counts as missing; missing numbers go
 * up to the highest volume the shop carries (the end of a series isn't known).
 */
export function buildSeriesPage(
  series: { slug: string; name: string },
  works: readonly SeriesWorkRow[],
): SeriesDetail {
  const carried = works.filter((w) => w.books.length > 0);
  const titleOrder = (a: SeriesWorkRow, b: SeriesWorkRow) => a.title.localeCompare(b.title);
  const volumes = carried
    .filter((w) => w.position !== null)
    .sort((a, b) => a.position! - b.position!);
  const hasReadingOrder = volumes.some(
    (v) => v.readingPosition !== null && v.readingPosition !== v.position,
  );
  const highest = volumes.at(-1)?.position ?? 0;
  const have = new Set(volumes.map((v) => v.position));
  return {
    slug: series.slug,
    name: series.name,
    volumes: volumes.map((v) => ({
      workId: v.workId,
      title: v.title,
      position: v.position!,
      readingPosition: hasReadingOrder ? v.readingPosition : null,
      books: [...v.books].sort(bookOrder),
    })),
    missing: Array.from({ length: highest }, (_, i) => i + 1).filter((n) => !have.has(n)),
    hasReadingOrder,
    boxSets: carried
      .filter((w) => w.position === null && w.covers.length > 1)
      .sort((a, b) => a.covers[0]! - b.covers[0]! || titleOrder(a, b))
      .map((w) => ({
        workId: w.workId,
        title: w.title,
        covers: [...w.covers].sort((x, y) => x - y),
        books: [...w.books].sort(bookOrder),
      })),
    companions: carried
      .filter((w) => w.position === null && w.covers.length <= 1)
      .sort(titleOrder)
      .map((w) => ({ workId: w.workId, title: w.title, books: [...w.books].sort(bookOrder) })),
  };
}

/** Volume numbers a reader owns from what they bought: volumes, and box sets' contents. */
export function ownedPositions(
  bought: readonly { position: number | null; covers: number[] }[],
): number[] {
  const positions = new Set<number>();
  for (const work of bought) {
    if (work.position !== null) positions.add(work.position);
    for (const n of work.covers) positions.add(n);
  }
  return [...positions].sort((a, b) => a - b);
}
