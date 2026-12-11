import type { BookListResponse } from "@shelfwise/shared";

import { T } from "@/i18n/client/T";
import type { Locale } from "@/i18n/config/config.types";
import { formatters } from "@/i18n/format/formatters";

/*
 * Open Library's counts and the shop's own counts are never shown as one number
 * (docs/DECISIONS.md D11).
 */

export function CatalogCount({
  lang,
  books,
  filtered,
}: {
  lang: Locale;
  books: BookListResponse;
  filtered: boolean;
}) {
  const { catalog } = books;
  const number = formatters(lang).number;
  return (
    <p className="mr-auto text-sm font-semibold tabular-nums" aria-live="polite">
      {catalog.source === "open-library" ? (
        catalog.matchingWorks === null ? (
          <T k="catalog.count.discover" />
        ) : (
          <>
            <T k="catalog.count.works" vars={{ count: number(catalog.matchingWorks) }} />
            {catalog.browsableWorks < catalog.matchingWorks && (
              <span className="font-normal text-ink-muted">
                <T k="catalog.count.browsable" vars={{ count: number(catalog.browsableWorks) }} />
              </span>
            )}
          </>
        )
      ) : (
        <>
          <T
            k={
              books.pageInfo.totalItems === 1
                ? "catalog.count.shop.one"
                : "catalog.count.shop.other"
            }
            vars={{ count: number(books.pageInfo.totalItems) }}
          />
          <span className="font-normal text-ink-muted">
            {filtered && (
              <T
                k={
                  books.pageInfo.totalItems === 1
                    ? "catalog.matchFilter.one"
                    : "catalog.matchFilters"
                }
              />
            )}
          </span>
        </>
      )}
    </p>
  );
}
