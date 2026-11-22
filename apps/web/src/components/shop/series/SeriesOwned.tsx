"use client";

import { formatVolumeNumbers } from "@/lib/series";

import { useSeriesOwned } from "./use-series-owned";

/** "You own volumes 1–3" at the top of the series page (signed in, from paid orders). */
export function SeriesOwnedNote({ slug }: { slug: string }) {
  const { positions } = useSeriesOwned(slug);
  if (positions.size === 0) return null;
  const list = [...positions];
  return (
    <p className="text-sm font-medium text-success" role="status">
      You own {list.length === 1 ? "volume" : "volumes"} {formatVolumeNumbers(list)}
    </p>
  );
}

/** A small "You own this" over a card, for a volume, box set or companion book bought. */
export function OwnedMark({
  slug,
  workId,
  positions,
}: {
  slug: string;
  workId: string;
  /** The volume numbers this card stands for (one, or a box set's). */
  positions: readonly number[];
}) {
  const owned = useSeriesOwned(slug);
  const mine =
    owned.workIds.has(workId) ||
    (positions.length > 0 && positions.every((p) => owned.positions.has(p)));
  if (!mine) return null;
  return (
    <p className="text-xs font-medium text-success">
      <span aria-hidden>✓ </span>You own this
    </p>
  );
}
