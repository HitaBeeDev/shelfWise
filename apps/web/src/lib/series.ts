import type { BookSeries, ProductSummary, SeriesVolume } from "@shelfwise/shared";

/** "1", "1–3", "1–3 and 5", "1, 3 and 6–7": volume numbers for a sentence. */
export function formatVolumeNumbers(positions: readonly number[]): string {
  const sorted = [...new Set(positions)].sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j]! + 1) j++;
    runs.push(j > i ? `${sorted[i]}–${sorted[j]}` : String(sorted[i]));
    i = j + 1;
  }
  if (runs.length <= 1) return runs[0] ?? "";
  return `${runs.slice(0, -1).join(", ")} and ${runs.at(-1)}`;
}

/** The volumes in publication order, or in the story's order when asked and known. */
export function volumesInOrder(
  volumes: readonly SeriesVolume[],
  order: "publication" | "reading",
): SeriesVolume[] {
  const key = (v: SeriesVolume) =>
    order === "reading" && v.readingPosition !== null ? v.readingPosition : v.position;
  return [...volumes].sort((a, b) => key(a) - key(b) || a.position - b.position);
}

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

/**
 * ★ "Buy all volumes" (CHECKLIST 25.5): one edition per volume the reader doesn't own, in
 * that language and in stock, the first by the API's order (paperback first). Volumes
 * with none are listed so the button can say what it leaves out. Pure, for tests.
 */
export function pickVolumeEditions(
  volumes: readonly SeriesVolume[],
  language: "en" | "de",
  owned: ReadonlySet<number>,
): { picks: ProductSummary[]; unavailable: number[]; owned: number[] } {
  const picks: ProductSummary[] = [];
  const unavailable: number[] = [];
  const skipped: number[] = [];
  for (const volume of volumes) {
    if (owned.has(volume.position)) {
      skipped.push(volume.position);
      continue;
    }
    const book = volume.books.find((b) => b.language === language && b.stock > 0);
    if (book) picks.push(book);
    else unavailable.push(volume.position);
  }
  return { picks, unavailable, owned: skipped };
}

const ORDINAL = new Intl.PluralRules("en-GB", { type: "ordinal" });
const SUFFIX: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };
/** 1 → "1st", 2 → "2nd", 23 → "23rd". */
export const ordinal = (n: number) => `${n}${SUFFIX[ORDINAL.select(n)]}`;

/**
 * What the book is in its series, after the series name (CHECKLIST 25.5): "Volume 3",
 * "Volumes 1–3 in one box", "Companion book".
 */
export function seriesPlace(series: Pick<BookSeries, "kind" | "position" | "covers">): string {
  if (series.kind === "volume") return `Volume ${series.position}`;
  if (series.kind === "boxSet") return `Volumes ${formatVolumeNumbers(series.covers)} in one box`;
  return "Companion book";
}
