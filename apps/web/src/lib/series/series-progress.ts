/** What a series page needs to know of a volume for "Next for you". */
export interface VolumeRef {
  position: number;
  title: string;
  /** Its first edition in the shop (in stock first); null when none is sold. */
  slug: string | null;
}

/**
 * Nothing until they own one: a stranger gets no nudge.
 */
export function seriesProgress(
  volumes: readonly VolumeRef[],
  missing: readonly number[],
  owned: ReadonlySet<number>,
): { owned: number; total: number; next: VolumeRef | null } | null {
  if (owned.size === 0) return null;
  const total = Math.max(0, ...volumes.map((v) => v.position), ...missing, ...owned);
  const next =
    [...volumes]
      .sort((a, b) => a.position - b.position)
      .find((v) => !owned.has(v.position) && v.slug !== null) ?? null;
  return { owned: owned.size, total, next };
}
