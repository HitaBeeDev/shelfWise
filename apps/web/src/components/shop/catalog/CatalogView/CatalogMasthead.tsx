import type { GenreTree } from "@shelfwise/shared";
import { Suspense } from "react";

import { SearchBar } from "@/components/shop/SearchBar/SearchBar";
import { GenreName } from "@/i18n/client/GenreName";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { CATALOG_SEARCH_ID } from "../../nav/catalog-search";

type Genre = GenreTree[number];

interface CatalogMastheadProps {
  genre: Pick<Genre, "slug" | "name"> | undefined;
  parent: Genre | undefined;
}

/**
 * Across both columns: a small crumb, then the page's name in the home page's two voices
 * ("ALL books.", "FICTION fantasy.", "ALL fiction."), compact so the books are right below.
 */
export function CatalogMasthead({ genre, parent }: CatalogMastheadProps) {
  return (
    <header className="grid gap-x-12 gap-y-4 lg:col-span-2 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,34rem)] lg:items-end">
      <div className="grid gap-1.5">
        <p
          data-catalog="fade"
          className="text-xs font-semibold tracking-[0.02em] text-ink-muted uppercase"
        >
          <Link
            href={routes.books()}
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            <T k="catalog.crumb" />
          </Link>
          {parent && (
            <>
              {" / "}
              <Link
                href={routes.genre(parent.slug)}
                className="hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
              >
                <GenreName slug={parent.slug} name={parent.name} />
              </Link>
            </>
          )}
        </p>
        <h1 className="flex flex-wrap items-baseline gap-x-[0.22em] text-[min(clamp(2.5rem,1.4rem+2.6vw,4.25rem),8.5dvh)] leading-[0.9] tracking-[-0.04em]">
          <span className="block overflow-hidden">
            <span data-catalog="line" className="block font-black uppercase">
              {parent ? <GenreName slug={parent.slug} name={parent.name} /> : <T k="catalog.all" />}
            </span>
          </span>
          <span className="block overflow-hidden pr-[0.08em] pb-[0.14em]">
            <em
              data-catalog="line"
              className="block font-editorial text-[1.08em] font-normal tracking-[0.005em] italic"
            >
              {genre ? <GenreName slug={genre.slug} name={genre.name} /> : <T k="catalog.books" />}
              <span className="text-vermilion">.</span>
            </em>
          </span>
        </h1>
      </div>
      {/* The catalog's search, beside the heading (below it under 1024px): the
          header has no search field here, so there is one box in sight. It searches
          the whole shop (the search page), with live suggestions under the box. */}
      <div id={CATALOG_SEARCH_ID} data-catalog="tool" className="grid gap-1.5 lg:pb-[0.35rem]">
        <p
          id="catalog-search-label"
          className="text-[0.6875rem] font-bold tracking-[0.14em] text-ink uppercase"
        >
          <T k="catalog.find" />
        </p>
        <Suspense fallback={<div className="h-12 border border-ink bg-surface" />}>
          <SearchBar variant="catalog" describedBy="catalog-search-label" />
        </Suspense>
      </div>
    </header>
  );
}
