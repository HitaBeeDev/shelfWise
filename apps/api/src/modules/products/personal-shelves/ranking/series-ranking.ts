/** Next in a series you own. */

export interface SeriesWork {
  workId: string;
  seriesId: string;
  position: number;
}

/**
 * The first work after the highest number owned. Skipped volumes aren't offered: owning a
 * later book says they read the earlier ones elsewhere.
 */
export function nextInSeries(
  ownedSeries: readonly { seriesId: string; maxPosition: number }[],
  works: readonly SeriesWork[],
  excludedWorks: ReadonlySet<string>,
): SeriesWork[] {
  const next: SeriesWork[] = [];
  for (const { seriesId, maxPosition } of ownedSeries) {
    const candidate = works
      .filter(
        (w) => w.seriesId === seriesId && w.position > maxPosition && !excludedWorks.has(w.workId),
      )
      .sort((a, b) => a.position - b.position)[0];
    if (candidate) next.push(candidate);
  }
  return next;
}

export function ownedSeries(
  owned: readonly { seriesId: string | null; position: number | null }[],
): { seriesId: string; maxPosition: number }[] {
  const max = new Map<string, number>();
  for (const { seriesId, position } of owned) {
    if (seriesId === null || position === null) continue;
    max.set(seriesId, Math.max(max.get(seriesId) ?? 0, position));
  }
  return [...max].map(([seriesId, maxPosition]) => ({ seriesId, maxPosition }));
}
