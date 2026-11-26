import { isbnFromQuery, type SearchConstraint, type SearchResponse } from "@shelfwise/shared";
import Link from "next/link";

import { BookCard } from "@/components/shop/BookCard";
import { BookGrid } from "@/components/shop/BookGrid";
import { formatCents } from "@/components/shop/PriceTag";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Pagination } from "@/components/ui/Pagination";
import { FORMAT_LABEL, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { ResultDelivery } from "./ResultDelivery";
import { SearchChips } from "./SearchChips";
import { SearchClickTracker } from "./SearchClickTracker";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

interface SearchResultsViewProps {
  result: SearchResponse;
  ignored: SearchConstraint[];
}

function pageHref(q: string, ignored: SearchConstraint[], page: number) {
  const params = new URLSearchParams({ q });
  if (ignored.length > 0) params.set("ignore", ignored.join(","));
  if (page > 1) params.set("page", String(page));
  return `/search?${params.toString()}`;
}

export function SearchResultsView({ result, ignored }: SearchResultsViewProps) {
  const { query, interpreted, items, pageInfo } = result;
  const offset = (pageInfo.page - 1) * pageInfo.limit;

  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <p className="text-sm text-ink-muted" aria-live="polite">
          {pageInfo.totalItems > 0
            ? `${pageInfo.totalItems} ${pageInfo.totalItems === 1 ? "book" : "books"} for “${query}”`
            : `No books matched “${query}” exactly`}
          {interpreted.likeBook && (
            <>
              {" · similar to "}
              <Link
                href={routes.book(interpreted.likeBook.slug)}
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                {interpreted.likeBook.title}
              </Link>
            </>
          )}
        </p>
        <SearchChips q={query} chips={interpreted.chips} ignored={ignored} />
      </div>

      {items.length > 0 ? (
        <SearchClickTracker searchId={result.searchId}>
          <ul className={GRID}>
            {items.map((book, i) => (
              <li key={book.id} data-result-slug={book.slug} data-result-position={offset + i}>
                <BookCard book={book} priority={i < 4} coverAction={<WishlistButton book={book} />}>
                  {book.matchReasons.length > 0 && (
                    <p className="text-xs text-ink-muted">
                      <span className="font-medium text-discovery">Matches:</span>{" "}
                      {book.matchReasons.join(" · ")}
                    </p>
                  )}
                  {book.alsoAvailableIn.length > 0 && (
                    <p className="relative z-10 text-xs text-ink-muted">
                      Also in{" "}
                      {book.alsoAvailableIn.map((edition, j) => (
                        <span key={edition.slug}>
                          {j > 0 && ", "}
                          <Link
                            href={routes.book(edition.slug)}
                            className="underline decoration-line-strong underline-offset-2 hover:text-ink"
                          >
                            {FORMAT_LABEL[edition.format].toLowerCase()}{" "}
                            {formatCents(edition.priceCents)}
                          </Link>
                        </span>
                      ))}
                    </p>
                  )}
                  <ResultDelivery stock={book.stock} />
                </BookCard>
              </li>
            ))}
          </ul>
        </SearchClickTracker>
      ) : (
        <ZeroResults result={result} ignored={ignored} />
      )}

      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => pageHref(query, ignored, p)}
        className="justify-self-center"
      />

      {/* After a long list is where people decide to refine. */}
      {items.length > 8 && (
        <p className="text-center text-sm text-ink-muted">
          Not quite right? Remove a chip above, or describe it differently.
        </p>
      )}
      {items.length > 0 && (
        <p className="text-center text-sm text-ink-muted">
          Looking for a book we don&apos;t have?{" "}
          <Link
            href={routes.accountSpecialOrders()}
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            Ask us to order it
          </Link>
        </p>
      )}
    </div>
  );
}

/**
 * ★ Zero results: a spelling fix that finds books, genres to browse, what to try, and
 * still real books that fit the budget.
 */
function ZeroResults({ result, ignored }: { result: SearchResponse; ignored: SearchConstraint[] }) {
  const isbn = isbnFromQuery(result.query);
  if (isbn) return <NoSuchIsbn isbn={isbn} />;
  const { interpreted, fallback } = result;
  const hard = interpreted.parsed.hard;
  const suggestions = fallback?.suggestions ?? [];
  const didYouMean = fallback?.didYouMean ?? null;
  const relatedGenres = fallback?.relatedGenres ?? [];
  const budget =
    hard.priceMaxCents !== undefined ? ` under ${formatCents(hard.priceMaxCents)}` : "";
  const language =
    hard.language === "de" ? " in German" : hard.language === "en" ? " in English" : "";

  return (
    <div className="grid gap-10">
      {didYouMean && (
        <p className="-mt-4 text-lg">
          Did you mean{" "}
          <Link
            // Keeps the removed chips: the fix was checked with them removed.
            href={pageHref(didYouMean, ignored, 1)}
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            {didYouMean}
          </Link>
          ?
        </p>
      )}
      <div className="grid max-w-2xl gap-3 rounded-md border border-dashed border-line-strong p-6">
        <h2 className="font-serif text-2xl">Nothing on the shelf matches all of that</h2>
        <p className="text-ink-muted">
          We never bend your limits (a book over budget won&apos;t sneak in), so the search came
          back empty. Some things to try:
        </p>
        <ul className="grid list-disc gap-1 pl-5 text-sm text-ink-muted">
          {interpreted.chips.length > 0 && (
            <li>Remove one of the chips above, for example the price or the length.</li>
          )}
          <li>Use fewer words, or describe the mood instead of the plot.</li>
          {!didYouMean && (
            <li>Check the spelling of names. We catch small typos, not every one.</li>
          )}
          <li>
            Looking for one particular book?{" "}
            <Link
              href={routes.accountSpecialOrders({ title: result.query })}
              className="font-medium text-accent underline-offset-4 hover:underline"
            >
              Ask us to order it
            </Link>
            : we can get most books in print within a few days.
          </li>
        </ul>
        {relatedGenres.length > 0 && (
          <nav aria-label="Related genres" className="mt-2 grid gap-2">
            <p className="text-sm font-medium text-ink">Or browse a genre:</p>
            <ul className="flex flex-wrap gap-2">
              {relatedGenres.map((genre) => (
                <li key={genre.id}>
                  <Link
                    href={routes.genre(genre.slug)}
                    className={cn(
                      "inline-flex h-8 items-center rounded-full border border-line-strong px-3 text-sm text-ink",
                      "transition-colors hover:border-accent hover:text-accent",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    )}
                  >
                    {genre.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      {suggestions.length > 0 && (
        <section className="grid gap-5" aria-labelledby="fallback-heading">
          <h2 id="fallback-heading" className="font-serif text-2xl tracking-tight">
            Popular books{language}
            {budget}
          </h2>
          <BookGrid books={suggestions} />
        </section>
      )}
    </div>
  );
}

/** An ISBN the shop doesn't sell: no popular shelf, the reader wants that one book. */
function NoSuchIsbn({ isbn }: { isbn: string }) {
  return (
    <div className="grid max-w-2xl gap-3 rounded-md border border-dashed border-line-strong p-6">
      <h2 className="font-serif text-2xl">We don&apos;t have ISBN {isbn}</h2>
      <p className="text-ink-muted">
        No edition on our shelves has this ISBN.{" "}
        <Link
          href={routes.accountSpecialOrders({ isbn })}
          className="font-medium text-accent underline-offset-4 hover:underline"
        >
          Ask us to order it
        </Link>
        : we can get most books in print within a few days. Or search by title or author instead.
      </p>
    </div>
  );
}
