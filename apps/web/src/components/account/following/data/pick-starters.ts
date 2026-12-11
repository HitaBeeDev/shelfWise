/**
 * Turned daily so the page changes. `day` is days since the epoch.
 */
export function pickStarters<T extends { slug: string; photo: unknown }>(
  ranked: readonly T[],
  day: number,
  count = 5,
): T[] {
  if (ranked.length === 0) return [];
  const start = day % ranked.length;
  const turned = [...ranked.slice(start), ...ranked.slice(0, start)];
  return [...turned.filter((w) => w.photo), ...turned.filter((w) => !w.photo)].slice(0, count);
}
