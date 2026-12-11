import type { SeriesVolume } from "@shelfwise/shared";

/** The volumes in publication order, or in the story's order when asked and known. */
export function volumesInOrder(
  volumes: readonly SeriesVolume[],
  order: "publication" | "reading",
): SeriesVolume[] {
  const key = (v: SeriesVolume) =>
    order === "reading" && v.readingPosition !== null ? v.readingPosition : v.position;
  return [...volumes].sort((a, b) => key(a) - key(b) || a.position - b.position);
}
