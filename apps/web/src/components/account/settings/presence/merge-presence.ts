import type { Shown } from "./shown.types";

/**
 * Removed items stay at their old place, marked `leaving`, so they can fade before the
 * others close the gap.
 */
export function mergePresence<T extends { id: string }>(
  previous: readonly Shown<T>[],
  next: readonly T[],
): Shown<T>[] {
  const ids = new Set(next.map((item) => item.id));
  const result: Shown<T>[] = next.map((item) => ({ item, leaving: false }));
  previous.forEach((shown, index) => {
    if (!ids.has(shown.item.id)) {
      result.splice(Math.min(index, result.length), 0, { item: shown.item, leaving: true });
    }
  });
  return result;
}
