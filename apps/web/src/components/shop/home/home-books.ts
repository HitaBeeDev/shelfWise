import type { Language, ProductSummary } from "@shelfwise/shared";

import { getBooks } from "@/lib/server-api";

/** Books in "Popular right now". */
export const POPULAR_SIZE = 6;
/** Enough candidates to fill the row with real covers, one edition per work. */
const CANDIDATES = 24;

const hasCover = (b: ProductSummary) => b.coverId !== null || b.coverUrl !== null;

/** The best-selling in-stock books in one language, one edition per work, covers first. */
export async function homeBooks(language: Language) {
  const { items } = await getBooks({
    language,
    inStock: true,
    sort: "relevance",
    limit: CANDIDATES,
  });
  const seen = new Set<string>();
  const unique = items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  const popular = [...unique.filter(hasCover), ...unique.filter((b) => !hasCover(b))].slice(
    0,
    POPULAR_SIZE,
  );
  return { popular };
}
