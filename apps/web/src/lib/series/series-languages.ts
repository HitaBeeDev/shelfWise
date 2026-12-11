import type { SeriesVolume } from "@shelfwise/shared";

/** The languages the series' volumes come in, most volumes first. */
export function seriesLanguages(volumes: readonly SeriesVolume[]): ("en" | "de")[] {
  const count = new Map<"en" | "de", number>();
  for (const volume of volumes) {
    for (const language of new Set(volume.books.map((b) => b.language))) {
      count.set(language, (count.get(language) ?? 0) + 1);
    }
  }
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([l]) => l);
}
