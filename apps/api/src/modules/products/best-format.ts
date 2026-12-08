export interface FormatCandidate {
  id: string;
  stock: number;
  priceCents: number;
  format: string;
  language: string;
}

/** In stock, then cheapest, then paperback, then id. */
export const bestFirst = <T extends FormatCandidate>(a: T, b: T) =>
  Number(b.stock > 0) - Number(a.stock > 0) ||
  a.priceCents - b.priceCents ||
  Number(a.format !== "PAPERBACK") - Number(b.format !== "PAPERBACK") ||
  a.id.localeCompare(b.id);

/**
 * Shared by the wishlist screen and the restock and price emails. `siblings` are the
 * work's active editions.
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
