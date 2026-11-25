import type { Language, ProductSummary } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard";
import { getBooks } from "@/lib/server-api";

/** One row of 6 from lg; 2 rows of 3 on a tablet; 2 rows of 2 on a phone. */
const COUNT = 6;
/** Enough candidates to fill the row with real covers, one edition per work. */
const CANDIDATES = 36;

/**
 * The best-selling in-stock books in one language, one edition per work, books with a
 * real cover first (a typographic fallback is fine on a shelf, less so as the shop's
 * first impression).
 */
function pick(books: ProductSummary[]): ProductSummary[] {
  const seen = new Set<string>();
  const unique = books.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  const withCover = unique.filter((b) => b.coverId !== null || b.coverUrl !== null);
  const without = unique.filter((b) => b.coverId === null && b.coverUrl === null);
  return [...withCover, ...without].slice(0, COUNT);
}

export async function FeaturedBooks({ language }: { language: Language }) {
  const { items } = await getBooks({
    language,
    inStock: true,
    sort: "relevance",
    limit: CANDIDATES,
  });
  const books = pick(items);
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-6 [&>li:nth-child(n+5)]:hidden sm:[&>li:nth-child(n+5)]:block">
      {books.map((book, i) => (
        <li key={book.id}>
          <BookCard
            book={book}
            // The English row is the default, above the fold on desktop: its covers are the LCP.
            priority={language === "en" && i < COUNT}
            sizes="(min-width: 1280px) 200px, (min-width: 1024px) 16vw, (min-width: 640px) 31vw, 45vw"
          />
        </li>
      ))}
    </ul>
  );
}
