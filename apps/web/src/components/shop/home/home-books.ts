import type { Language, ProductSummary } from "@shelfwise/shared";

import { getBooks } from "@/lib/server-api";

/** Books on the hero's bookcase: two shelves of five. */
export const HERO_SHELF_SIZE = 10;
/** Books in "Popular right now", after the hero's. */
export const POPULAR_SIZE = 6;
/** Enough candidates to fill both with real covers, one edition per work. */
const CANDIDATES = 48;

const hasCover = (b: ProductSummary) => b.coverId !== null || b.coverUrl !== null;

/**
 * The best-selling in-stock books in one language, one edition per work. The hero's
 * bookcase takes the first ten with a real cover (it is the shop's first impression); the
 * popular row takes the next six, covers first, never repeating a hero book. getBooks is
 * cached, so the hero and the row share one request.
 */
export async function homeBooks(language: Language) {
  const { items } = await getBooks({
    language,
    inStock: true,
    sort: "relevance",
    limit: CANDIDATES,
  });
  const seen = new Set<string>();
  const unique = items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  const shelf = unique.filter(hasCover).slice(0, HERO_SHELF_SIZE);
  const onShelf = new Set(shelf.map((b) => b.id));
  const rest = unique.filter((b) => !onShelf.has(b.id));
  const popular = [...rest.filter(hasCover), ...rest.filter((b) => !hasCover(b))].slice(
    0,
    POPULAR_SIZE,
  );
  return { shelf, popular };
}
