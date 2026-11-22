import type { BookSeries, ProductSummary, SeriesDetail, SeriesNeighbour } from "@shelfwise/shared";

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

/** A work of the series as the book page loads it: its editions as slug + language. */
export interface BookSeriesWork {
  workId: string;
  title: string;
  position: number | null;
  readingPosition: number | null;
  covers: number[];
  editions: { slug: string; language: string; stock: number }[];
}

/**
 * ★ The book page's series line (CHECKLIST 25.5) for the work `workId`. Pure, for tests.
 * Neighbours are volumes the shop carries, linked to an edition in the reader's language
 * (this edition's) when there is one, in stock first. A box set's neighbours are the
 * volumes either side of what it holds; a companion book has none.
 */
export function bookSeriesInfo(
  series: { slug: string; name: string },
  workId: string,
  language: string,
  works: readonly BookSeriesWork[],
): BookSeries | null {
  const current = works.find((w) => w.workId === workId);
  if (!current) return null;
  const carried = works
    .filter((w) => w.position !== null && w.editions.length > 0)
    .sort((a, b) => a.position! - b.position!);
  const hasReadingOrder = carried.some(
    (v) => v.readingPosition !== null && v.readingPosition !== v.position,
  );
  const neighbour = (w: BookSeriesWork | undefined): SeriesNeighbour | null => {
    if (!w) return null;
    const rank = (e: BookSeriesWork["editions"][number]) =>
      (e.language === language ? 0 : 2) + (e.stock > 0 ? 0 : 1);
    const edition = [...w.editions].sort((a, b) => rank(a) - rank(b))[0]!;
    return { position: w.position!, title: w.title, slug: edition.slug };
  };
  const before = (n: number) => carried.filter((v) => v.position! < n).at(-1);
  const after = (n: number) => carried.find((v) => v.position! > n);

  const base = {
    slug: series.slug,
    name: series.name,
    volumeCount: carried.length,
    readBefore: null,
    readAfter: null,
  };
  if (current.position !== null) {
    const reading = hasReadingOrder ? current.readingPosition : null;
    const byReading = carried
      .filter((v) => v.readingPosition !== null)
      .sort((a, b) => a.readingPosition! - b.readingPosition!);
    return {
      ...base,
      kind: "volume",
      position: current.position,
      readingPosition: reading,
      covers: [],
      previous: neighbour(before(current.position)),
      next: neighbour(after(current.position)),
      readBefore:
        reading === null
          ? null
          : neighbour(byReading.filter((v) => v.readingPosition! < reading).at(-1)),
      readAfter:
        reading === null ? null : neighbour(byReading.find((v) => v.readingPosition! > reading)),
    };
  }
  if (current.covers.length > 1) {
    const covers = [...current.covers].sort((a, b) => a - b);
    return {
      ...base,
      kind: "boxSet",
      position: null,
      readingPosition: null,
      covers,
      previous: neighbour(before(covers[0]!)),
      next: neighbour(after(covers.at(-1)!)),
    };
  }
  return {
    ...base,
    kind: "companion",
    position: null,
    readingPosition: null,
    covers: [],
    previous: null,
    next: null,
  };
}
