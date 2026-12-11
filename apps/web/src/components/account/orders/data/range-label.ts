/**
 * "Any date", "From 4 Dec 2026", "Until 7 Dec 2026" or "4 Dec 2026 – 7 Dec 2026".
 */
export function rangeLabel(
  from: string | undefined,
  to: string | undefined,
  format: (day: string) => string,
  words: { any: string; from: string; until: string },
): string {
  if (from && to) return `${format(from)} – ${format(to)}`;
  if (from) return `${words.from} ${format(from)}`;
  if (to) return `${words.until} ${format(to)}`;
  return words.any;
}
