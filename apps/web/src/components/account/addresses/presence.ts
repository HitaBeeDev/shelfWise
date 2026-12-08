/** One address as the list shows it: still there, or fading out after a confirmed removal. */
export type Shown<T> = { item: T; leaving: boolean };

/**
 * The list to show after the saved data changes: the new items in the server's order,
 * and every item that just went away kept at its old place, marked `leaving`, so it can
 * fade before the others close the gap. Items already leaving stay leaving.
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
