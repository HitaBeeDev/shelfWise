import type { BookSeries, SeriesNeighbour } from "@shelfwise/shared";

export interface BookSeriesWork {
  workId: string;
  title: string;
  position: number | null;
  readingPosition: number | null;
  covers: number[];
  editions: { slug: string; language: string; stock: number }[];
}

/**
 * A box set's neighbours are the volumes either side of what it holds; a companion book
 * has none.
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
