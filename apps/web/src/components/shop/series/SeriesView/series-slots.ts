import type { SeriesDetail } from "@shelfwise/shared";

import { volumesInOrder } from "@/lib/series/volumes-in-order";

type Volume = SeriesDetail["volumes"][number];

export type SeriesSlot =
  { kind: "volume"; n: number; volume: Volume } | { kind: "missing"; n: number; volume: null };

/**
 * In publication order a missing number takes its place in the row; its place in the
 * story isn't known, so reading order lists them after.
 */
export function seriesSlots(series: SeriesDetail, reading: boolean): SeriesSlot[] {
  const volumes = volumesInOrder(series.volumes, reading ? "reading" : "publication");
  const present = volumes.map((v): SeriesSlot => ({ kind: "volume", n: v.position, volume: v }));
  if (reading) return present;
  const missing = series.missing.map((n): SeriesSlot => ({ kind: "missing", n, volume: null }));
  return [...present, ...missing].sort((a, b) => a.n - b.n);
}
