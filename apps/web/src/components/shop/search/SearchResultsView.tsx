import { isbnFromQuery, type SearchConstraint, type SearchResponse } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard";
import { BookGrid } from "@/components/shop/BookGrid";
import { formatCents } from "@/components/shop/PriceTag";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { Pagination } from "@/components/ui/Pagination";
import { Reveal } from "@/components/ui/Reveal";
import { GenreName, Link } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { getT, richText, type TFunction } from "@/i18n/messages";
import { localizeSearchText } from "@/i18n/search-text";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { ResultDelivery } from "./ResultDelivery";
import { SearchChips } from "./SearchChips";
import { SearchClickTracker } from "./SearchClickTracker";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

interface SearchResultsViewProps {
  lang: Locale;
  result: SearchResponse;
  ignored: SearchConstraint[];
}

function pageHref(q: string, ignored: SearchConstraint[], page: number) {
  const params = new URLSearchParams({ q });
  if (ignored.length > 0) params.set("ignore", ignored.join(","));
  if (page > 1) params.set("page", String(page));
  return `/search?${params.toString()}`;
}

const accent = "font-medium text-accent underline-offset-4 hover:underline";

export function SearchResultsView({ lang, result, ignored }: SearchResultsViewProps) {
  const t = getT(lang);
  const { query, interpreted, items, pageInfo } = result;
  const offset = (pageInfo.page - 1) * pageInfo.limit;

  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <p className="text-sm text-ink-muted" aria-live="polite">
          {pageInfo.totalItems > 0
            ? t(pageInfo.totalItems === 1 ? "search.results.one" : "search.results.other", {
                count: pageInfo.totalItems,
                q: query,
              })
            : t("search.noExact", { q: query })}
          {interpreted.likeBook && (
            <>
              {t("search.similarTo")}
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
          <Reveal>
            <ul className={GRID}>
              {items.map((book, i) => (
                <li key={book.id} data-result-slug={book.slug} data-result-position={offset + i}>
                  <BookCard
                    book={book}
                    priority={i < 4}
                    coverAction={<WishlistButton book={book} />}
                  >
                    {book.matchReasons.length > 0 && (
                      <p className="text-xs text-ink-muted">
                        <span className="font-medium text-discovery">{t("search.matches")}</span>{" "}
                        {book.matchReasons.map((r) => localizeSearchText(lang, r)).join(" · ")}
                      </p>
                    )}
                    {book.alsoAvailableIn.length > 0 && (
                      <p className="relative z-10 text-xs text-ink-muted">
                        {t("search.alsoIn")}{" "}
                        {book.alsoAvailableIn.map((edition, j) => (
                          <span key={edition.slug}>
                            {j > 0 && ", "}
                            <Link
                              href={routes.book(edition.slug)}
                              className="underline decoration-line-strong underline-offset-2 hover:text-ink"
                            >
                              {lang === "en"
                                ? t(`format.${edition.format}.label`).toLowerCase()
                                : t(`format.${edition.format}.label`)}{" "}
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
          </Reveal>
        </SearchClickTracker>
      ) : (
        <ZeroResults t={t} result={result} ignored={ignored} />
      )}

      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => pageHref(query, ignored, p)}
        className="justify-self-center"
      />

      {/* After a long list is where people decide to refine. */}
      {items.length > 8 && (
        <p className="text-center text-sm text-ink-muted">{t("search.notQuite")}</p>
      )}
      {items.length > 0 && (
        <p className="text-center text-sm text-ink-muted">
          {richText(t("search.dontHave"), {
            link: <Link href={routes.accountSpecialOrders()} className={accent} />,
          })}
        </p>
      )}
    </div>
  );
}

/**
 * ★ Zero results: a spelling fix that finds books, genres to browse, what to try, and
 * still real books that fit the budget.
 */
function ZeroResults({
  t,
  result,
  ignored,
}: {
  t: TFunction;
  result: SearchResponse;
  ignored: SearchConstraint[];
}) {
  const isbn = isbnFromQuery(result.query);
  if (isbn) return <NoSuchIsbn t={t} isbn={isbn} />;
  const { interpreted, fallback } = result;
  const hard = interpreted.parsed.hard;
  const suggestions = fallback?.suggestions ?? [];
  const didYouMean = fallback?.didYouMean ?? null;
  const relatedGenres = fallback?.relatedGenres ?? [];
  const budget =
    hard.priceMaxCents !== undefined
      ? t("search.popular.under", { price: formatCents(hard.priceMaxCents) })
      : "";
  const language =
    hard.language === "de"
      ? t("search.popular.inGerman")
      : hard.language === "en"
        ? t("search.popular.inEnglish")
        : "";

  return (
    <div className="grid gap-10">
      {didYouMean && (
        <p className="-mt-4 text-lg">
          {richText(t("search.didYouMean", { q: didYouMean }), {
            // Keeps the removed chips: the fix was checked with them removed.
            link: <Link href={pageHref(didYouMean, ignored, 1)} className={accent} />,
          })}
        </p>
      )}
      <div className="grid max-w-2xl gap-3 rounded-md border border-dashed border-line-strong p-6">
        <h2 className="font-serif text-2xl">{t("search.nothing.title")}</h2>
        <p className="text-ink-muted">{t("search.nothing.body")}</p>
        <ul className="grid list-disc gap-1 pl-5 text-sm text-ink-muted">
          {interpreted.chips.length > 0 && <li>{t("search.try.chip")}</li>}
          <li>{t("search.try.fewer")}</li>
          {!didYouMean && <li>{t("search.try.spelling")}</li>}
          <li>
            {richText(t("search.try.order"), {
              link: (
                <Link
                  href={routes.accountSpecialOrders({ title: result.query })}
                  className={accent}
                />
              ),
            })}
          </li>
        </ul>
        {relatedGenres.length > 0 && (
          <nav aria-label={t("search.relatedGenres")} className="mt-2 grid gap-2">
            <p className="text-sm font-medium text-ink">{t("search.browseGenre")}</p>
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
                    <GenreName slug={genre.slug} name={genre.name} />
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
            {t("search.popular")}
            {language}
            {budget}
          </h2>
          <BookGrid books={suggestions} />
        </section>
      )}
    </div>
  );
}

/** An ISBN the shop doesn't sell: no popular shelf, the reader wants that one book. */
function NoSuchIsbn({ t, isbn }: { t: TFunction; isbn: string }) {
  return (
    <div className="grid max-w-2xl gap-3 rounded-md border border-dashed border-line-strong p-6">
      <h2 className="font-serif text-2xl">{t("search.isbn.title", { isbn })}</h2>
      <p className="text-ink-muted">
        {richText(t("search.isbn.body"), {
          link: <Link href={routes.accountSpecialOrders({ isbn })} className={accent} />,
        })}
      </p>
    </div>
  );
}
