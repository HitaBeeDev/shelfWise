import { type ShelfEntry } from "@shelfwise/shared";

/**
 * Reading history: finished books by year, newest first, each year newest first; books
 * marked Read without a date come last.
 */
export function readingHistory(
  entries: ShelfEntry[],
): { year: number | null; entries: ShelfEntry[] }[] {
  const read = entries.filter((e) => e.status === "READ");
  const byYear = new Map<number | null, ShelfEntry[]>();
  for (const e of read) {
    const year = e.finishedOn ? Number(e.finishedOn.slice(0, 4)) : null;
    byYear.set(year, [...(byYear.get(year) ?? []), e]);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : b - a))
    .map(([year, list]) => ({
      year,
      entries: list.sort(
        (a, b) =>
          (b.finishedOn ?? "").localeCompare(a.finishedOn ?? "") || a.title.localeCompare(b.title),
      ),
    }));
}
