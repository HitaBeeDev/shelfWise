// Picks an edition's Open Library cover id (docs/DATA_SOURCES.md "Covers"). Pure.
//
// Only the id is stored (Product.coverId); the shop builds the URL with
// openLibraryCoverUrl() from @shelfwise/shared, always /b/id/{coverId}. The pipeline
// never downloads a cover and never asks for one by ISBN.

/**
 * The edition's own cover: the first positive id from the Books API record
 * (`details.covers`), else the search index's edition `cover_i`. Open Library marks a
 * deleted cover with -1, so ids ≤ 0 are skipped.
 *
 * Deliberately no fallback to the work's cover: that is another edition's cover (often
 * a different language or format). Null → the shop draws the generated fallback cover.
 */
export function pickCoverId(edition: {
  covers?: readonly number[] | null;
  searchCoverId?: number | null;
}): number | null {
  const candidates = [...(edition.covers ?? []), edition.searchCoverId ?? null];
  return candidates.find((id): id is number => Number.isInteger(id) && id! > 0) ?? null;
}
