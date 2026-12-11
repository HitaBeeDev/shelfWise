import { notFound } from "next/navigation";

import { ItemListJsonLd } from "@/components/seo/ItemListJsonLd/ItemListJsonLd";
import type { Locale } from "@/i18n/config/config.types";
import { genreNameIn } from "@/i18n/messages/genre-name-in";
import type { CatalogSearchParams } from "@/lib/catalog-params/catalog-params.types";
import { FILTER_KEYS, hasActiveFilters } from "@/lib/catalog-params/has-active-filters";
import { toBookListQuery } from "@/lib/catalog-params/to-book-list-query";
import { routes } from "@/lib/routes";
import { getBooks } from "@/lib/server-api/get-books";
import { getCatalogFacets } from "@/lib/server-api/get-catalog-facets";
import { getGenreTree } from "@/lib/server-api/get-genre-tree";

import { BackToTop } from "../BackToTop";
import { CatalogMotion } from "../CatalogMotion";
import { CatalogNavigationProvider } from "../CatalogNavigation/CatalogNavigationProvider";
import { CatalogMasthead } from "./CatalogMasthead";
import { CatalogResults } from "./CatalogResults";
import { CatalogSidebar } from "./CatalogSidebar";
import { clearFiltersHref } from "./clear-filters-href";

export interface CatalogViewProps {
  lang: Locale;
  /** Undefined = all books. */
  genreSlug?: string;
  searchParams: CatalogSearchParams;
}

/**
 * Server-rendered from the URL, so every filter combination is a real, shareable,
 * crawlable page.
 */
export async function CatalogView({ lang, genreSlug, searchParams }: CatalogViewProps) {
  const [tree, books, facets] = await Promise.all([
    getGenreTree(),
    getBooks(toBookListQuery(searchParams, genreSlug)),
    getCatalogFacets(genreSlug),
  ]);

  const allGenres = tree.flatMap((g) => [g, ...g.children]);
  const genre = genreSlug ? allGenres.find((g) => g.slug === genreSlug) : undefined;
  if (genreSlug && !genre) notFound();
  const parent = genre
    ? tree.find((g) => g.children.some((c) => c.slug === genre.slug))
    : undefined;

  const basePath = genreSlug ? routes.genre(genreSlug) : routes.books();
  const activeCount = FILTER_KEYS.filter((k) => searchParams[k] !== undefined).length;

  return (
    <CatalogNavigationProvider>
      <CatalogMotion />
      <BackToTop />
      {/* A genre's books for search engines, as this page shows them. */}
      {genre && books.items.length > 0 && (
        <ItemListJsonLd
          name={genreNameIn(lang, genre.slug, genre.name)}
          path={basePath}
          lang={lang}
          books={books.items}
          offset={(books.pageInfo.page - 1) * books.pageInfo.limit}
          total={books.pageInfo.totalItems}
        />
      )}
      <div className="relative mx-auto grid w-full max-w-shell gap-x-8 gap-y-5 px-6 pt-5 pb-12 md:px-12 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:px-16 [@media(max-height:820px)]:gap-y-4 [@media(max-height:820px)]:pt-3">
        <CatalogMasthead genre={genre} parent={parent} />
        <CatalogSidebar
          tree={tree}
          genreSlug={genreSlug}
          facets={facets}
          activeCount={activeCount}
          clearHref={clearFiltersHref(basePath, searchParams)}
        />
        <CatalogResults
          lang={lang}
          books={books}
          facets={facets}
          genreSlug={genreSlug}
          basePath={basePath}
          searchParams={searchParams}
          filtered={hasActiveFilters(searchParams)}
          activeCount={activeCount}
        />
      </div>
    </CatalogNavigationProvider>
  );
}
