import type { ProductSummary } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard";
import { Shelf } from "@/components/shop/Shelf";
import { T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { getBooks } from "@/lib/server-api";

import { ShelfScroller } from "./ShelfScroller";

const SHOWN = 10;
const CANDIDATES = 30;

/** One edition per work, real covers first. */
function distinct(items: ProductSummary[]) {
  const seen = new Set<string>();
  const unique = items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  const covered = (b: ProductSummary) => b.coverId !== null || b.coverUrl !== null;
  return [...unique.filter(covered), ...unique.filter((b) => !covered(b))].slice(0, SHOWN);
}

/**
 * ★ "Trending now", honestly: the shop's bestsellers, ordered by copies sold in paid
 * orders over the last 90 days (the catalog's own `bestselling` sort), ranked. Large
 * covers, a big ranking numeral, no boxes.
 */
export async function TrendingNow() {
  const books = distinct(
    (await getBooks({ sort: "bestselling", inStock: true, limit: CANDIDATES })).items,
  );
  if (books.length === 0) return null;

  return (
    <Shelf
      eyebrow={<T k="home.trending.eyebrow" />}
      title={<T k="home.trending.title" />}
      description={<T k="home.trending.description" />}
      headingId="shelf-trending"
      href={`${routes.books()}?sort=bestselling`}
    >
      <ShelfScroller labelKey="home.trending.title">
        {books.map((book, i) => (
          <li key={book.id} className="relative pt-6 pl-7 sm:pl-9">
            {/* The rank, set large behind the book's top-left corner. */}
            <span
              aria-hidden
              className="pointer-events-none absolute top-0 left-0 font-serif text-[4.5rem] leading-none text-bronze/70 italic tabular-nums sm:text-[5.5rem]"
            >
              {i + 1}
            </span>
            <span className="sr-only">
              <T k="home.trending.rank" vars={{ n: i + 1 }} />
            </span>
            <BookCard
              book={book}
              className="relative"
              sizes="(min-width: 1280px) 220px, (min-width: 768px) 23vw, 44vw"
            />
          </li>
        ))}
      </ShelfScroller>
    </Shelf>
  );
}
