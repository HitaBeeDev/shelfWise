import type { BookListResponse } from "@shelfwise/shared";

import { T } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { formatters } from "@/i18n/format";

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

/**
 * Explains why the shop's own books answered: a filter Open Library has no data for, or
 * Open Library isn't answering.
 */
export function CatalogSourceNote({ books }: { books: BookListResponse }) {
  const { catalog } = books;
  if (catalog.source !== "shop" || catalog.reason === "live-off") return null;
  return (
    <p className="text-xs text-pretty text-ink-muted">
      <T
        k={
          catalog.reason === "shop-data" ? "catalog.source.shopData" : "catalog.source.unavailable"
        }
      />
    </p>
  );
}
