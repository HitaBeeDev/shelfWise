import type { ProductSummary, SeriesVolume } from "@shelfwise/shared";

/**
 * Volumes with no matching edition are listed so the button can say what it leaves out.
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
