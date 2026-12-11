import { type SearchConstraint, type SearchResponse } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard/BookCard";
import { Pagination } from "@/components/ui/Pagination";
import { Link } from "@/i18n/client/Link";
import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";
import { bookGrid } from "@/lib/book-grid";
import { routes } from "@/lib/routes";

import { ResultDelivery } from "../ResultDelivery/ResultDelivery";
import { SearchChips } from "../SearchChips/SearchChips";
import { SearchClickTracker } from "../SearchClickTracker";
import { pageHref } from "./page-href";
import { ResultExtras } from "./ResultExtras";
import { ZeroResults } from "./ZeroResults";

const GRID = bookGrid();

export interface SearchResultsViewProps {
  lang: Locale;
  result: SearchResponse;
  ignored: SearchConstraint[];
}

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
          <ul className={GRID}>
            {items.map((book, i) => (
              <li key={book.id} data-result-slug={book.slug} data-result-position={offset + i}>
                <BookCard book={book} priority={i < 4}>
                  <ResultExtras book={book} lang={lang} />
                  <ResultDelivery stock={book.stock} />
                </BookCard>
              </li>
            ))}
          </ul>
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
    </div>
  );
}
