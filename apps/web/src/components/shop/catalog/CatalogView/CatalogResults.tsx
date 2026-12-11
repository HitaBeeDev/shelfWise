import type { BookListResponse, CatalogFacets } from "@shelfwise/shared";

import { BookGrid } from "@/components/shop/BookGrid/BookGrid";
import { Pagination } from "@/components/ui/Pagination";
import type { Locale } from "@/i18n/config/config.types";
import type { CatalogSearchParams } from "@/lib/catalog-params/catalog-params.types";
import { withParams } from "@/lib/catalog-params/with-params";

import { CatalogChips } from "../CatalogChips";
import { PendingResults } from "../CatalogNavigation/PendingResults";
import { CatalogShelves } from "../CatalogShelves/CatalogShelves";
import { CatalogCount } from "../CatalogSource/CatalogCount";
import { CatalogSourceNote } from "../CatalogSource/CatalogSourceNote";
import { MobileFilters } from "../MobileFilters";
import { SortSelect } from "../SortSelect";
import { CatalogEmpty } from "./CatalogEmpty";

interface CatalogResultsProps {
  lang: Locale;
  books: BookListResponse;
  facets: CatalogFacets;
  genreSlug: string | undefined;
  basePath: string;
  searchParams: CatalogSearchParams;
  filtered: boolean;
  activeCount: number;
}

export function CatalogResults(props: CatalogResultsProps) {
  const { lang, books, facets, basePath, searchParams, filtered } = props;
  const { page, totalPages, totalItems } = books.pageInfo;
  const total = books.catalog.source === "shop" ? totalItems : books.items.length;
  return (
    <div className="grid min-w-0 content-start gap-4">
      {/* The filter chips sit right above the grid they change. */}
      <div className="grid gap-3">
        {!props.genreSlug && <CatalogShelves />}
        <div
          data-catalog="tool"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-ink/20 py-1.5"
        >
          <CatalogCount lang={lang} books={books} filtered={filtered} />
          <MobileFilters activeCount={props.activeCount} total={total} facets={facets} />
          <SortSelect
            curated={
              books.catalog.source === "open-library" && books.catalog.matchingWorks === null
            }
          />
        </div>
        <CatalogChips lang={lang} basePath={basePath} searchParams={searchParams} facets={facets} />
        <CatalogSourceNote books={books} />
      </div>
      <PendingResults>
        {books.items.length > 0 ? (
          <BookGrid
            books={books.items}
            priorityCount={5}
            variant="editorial"
            className="gap-x-4 lg:max-xl:grid-cols-3 xl:max-[1399px]:grid-cols-4"
          />
        ) : (
          <CatalogEmpty filtered={filtered} basePath={basePath} />
        )}
      </PendingResults>
      <Pagination
        page={page}
        totalPages={totalPages}
        hrefForPage={(p) =>
          withParams(basePath, searchParams, { page: p === 1 ? undefined : String(p) })
        }
        className="justify-self-center"
      />
    </div>
  );
}
