/** An edition as far as "which format to show" cares. */
export interface FormatCandidate {
  id: string;
  stock: number;
  priceCents: number;
  format: string;
  language: string;
}

/** Best format first: in stock, then cheapest, then paperback, then id. */
export const bestFirst = <T extends FormatCandidate>(a: T, b: T) =>
  Number(b.stock > 0) - Number(a.stock > 0) ||
  a.priceCents - b.priceCents ||
  Number(a.format !== "PAPERBACK") - Number(b.format !== "PAPERBACK") ||
  a.id.localeCompare(b.id);

/**
 * ★ What a wishlist entry stands for now (CHECKLIST 25.6). This edition, or for "any
 * format" the title's active editions in the saved edition's language, best first.
 * `siblings` are the work's active editions (the saved one among them when active).
 * Pure: the wishlist screen and the restock / price emails use the same rule.
 */
export function entryFormats<S extends FormatCandidate, E extends FormatCandidate>(
  saved: S,
  siblings: readonly E[],
  anyFormat: boolean,
): { shown: S | E; options: E[]; available: boolean } {
  if (!anyFormat) return { shown: saved, options: [], available: saved.stock > 0 };
  const options = siblings.filter((e) => e.language === saved.language).sort(bestFirst);
  const shown = options[0] ?? saved;
  return { shown, options, available: options.some((e) => e.stock > 0) };
}
