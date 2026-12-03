import type { BookListResponse } from "@shelfwise/shared";

import { T } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { formatters } from "@/i18n/format";

/*
 * ★ What the catalog's count means (docs/DECISIONS.md D11). Live pages count Open
 * Library's matching works (approximate, and not the shop's stock); a page the shop's
 * own books answered counts those. The two are never shown as one number.
 */

/** The toolbar's count: Open Library works, the Discover mix, or the shop's books. */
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
 * Under the toolbar, only when the shop's own books answered: why, in one quiet line. A
 * price, rating or delivery filter is about Shelfwise's demo data, which Open Library
 * doesn't have; or Open Library isn't answering.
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
