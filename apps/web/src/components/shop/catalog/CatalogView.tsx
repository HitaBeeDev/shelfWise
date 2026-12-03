import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";

import { ItemListJsonLd } from "@/components/seo/ItemListJsonLd";
import { BookGrid } from "@/components/shop/BookGrid";
import { Arrow } from "@/components/shop/home/Arrow";
import { SearchBar } from "@/components/shop/SearchBar";
import { Pagination } from "@/components/ui/Pagination";
import { GenreName, Landmark, Link, T } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { genreNameIn } from "@/i18n/messages";
import {
  type CatalogSearchParams,
  FILTER_KEYS,
  hasActiveFilters,
  toBookListQuery,
  withParams,
} from "@/lib/catalog-params";
import { routes } from "@/lib/routes";
import { getBooks, getCatalogFacets, getGenreTree } from "@/lib/server-api";
import { cn } from "@/lib/utils";

import { CATALOG_SEARCH_ID } from "../nav/catalog-search";
import { BackToTop } from "./BackToTop";
import { CatalogChips } from "./CatalogChips";
import { CatalogMotion } from "./CatalogMotion";
import { CatalogNavigationProvider, PendingResults } from "./CatalogNavigation";
import { CatalogShelves } from "./CatalogShelves";
import { CatalogCount, CatalogSourceNote } from "./CatalogSource";
import { FilterPanel } from "./FilterPanel";
import { MobileFilters } from "./MobileFilters";
import { SortSelect } from "./SortSelect";

interface CatalogViewProps {
  lang: Locale;
  /** Undefined = all books. */
  genreSlug?: string;
  searchParams: CatalogSearchParams;
}

/**
 * The whole catalog for one genre (or all books). Server-rendered from the URL, so every
 * filter combination is a real, shareable, crawlable page.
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
  const filtered = hasActiveFilters(searchParams);
  const activeCount = FILTER_KEYS.filter((k) => searchParams[k] !== undefined).length;
  const { page, totalPages, totalItems } = books.pageInfo;
  const total = books.catalog.source === "shop" ? totalItems : books.items.length;

  return (
    <CatalogNavigationProvider>
      <CatalogMotion />
      <BackToTop />
      {/* A genre's books for search engines, as this page shows them (CHECKLIST: SEO). */}
      {genre && books.items.length > 0 && (
        <ItemListJsonLd
          name={genreNameIn(lang, genre.slug, genre.name)}
          path={basePath}
          lang={lang}
          books={books.items}
          offset={(page - 1) * books.pageInfo.limit}
          total={totalItems}
        />
      )}
      <div className="relative mx-auto grid w-full max-w-shell gap-x-8 gap-y-5 px-6 pt-5 pb-12 md:px-12 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:px-16 [@media(max-height:820px)]:gap-y-4 [@media(max-height:820px)]:pt-3">
        {/* ★ The masthead, across both columns: a small crumb, then the page's name in the
            home page's two voices ("ALL books.", "FICTION fantasy.", "ALL fiction."), the
            vermilion full stop, compact so the books are right below. */}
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
                  {parent ? (
                    <GenreName slug={parent.slug} name={parent.name} />
                  ) : (
                    <T k="catalog.all" />
                  )}
                </span>
              </span>
              <span className="block overflow-hidden pr-[0.08em] pb-[0.14em]">
                <em
                  data-catalog="line"
                  className="block font-editorial text-[1.08em] font-normal tracking-[0.005em] italic"
                >
                  {genre ? (
                    <GenreName slug={genre.slug} name={genre.name} />
                  ) : (
                    <T k="catalog.books" />
                  )}
                  <span className="text-vermilion">.</span>
                </em>
              </span>
            </h1>
          </div>
          {/* ★ The catalog's search, beside the heading (below it under 1024px): the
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

        {/* ★ Sticky from 1024px: it stays beside the books all the way down, under the
            pinned header (72px) with 16px to spare, and scrolls on its own (thin rule of a
            scrollbar) when open filter groups are taller than the window. Its grid area
            ends with the results, so it stops before the footer by itself. The -mx/px pair
            keeps its width while giving focus rings room inside the scroll box. */}
        <Landmark
          as="aside"
          labelKey="catalog.sidebar"
          data-catalog="side"
          className="hidden lg:sticky lg:top-[5.5rem] lg:-mx-2 lg:grid lg:max-h-[calc(100dvh-6.5rem)] lg:[scrollbar-width:thin] lg:[scrollbar-color:color-mix(in_srgb,var(--color-ink),transparent_75%)_transparent] lg:content-start lg:gap-6 lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:px-2 lg:pb-2"
        >
          {activeCount > 0 && (
            // What's filtered, wherever the reader is on the page, and one way out.
            <div className="flex items-baseline justify-between gap-3 border-y border-ink/20 py-2 text-xs">
              <span className="font-semibold">
                <T
                  k={
                    activeCount === 1 ? "catalog.filtersActive.one" : "catalog.filtersActive.other"
                  }
                  vars={{ count: activeCount }}
                />
              </span>
              <Link
                href={withParams(
                  basePath,
                  searchParams,
                  Object.fromEntries([
                    ["page", undefined],
                    ...FILTER_KEYS.map((k) => [k, undefined]),
                  ]) as Record<string, undefined>,
                )}
                scroll={false}
                className="text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <T k="catalog.clearAll" />
              </Link>
            </div>
          )}
          {/* The genres as an editorial index: the two families in italic serif, their
              genres in plain rows, the current one on lime. No counts: the shelves are
              Open Library's (D11), whose per-genre totals would cost a request each. */}
          <Landmark labelKey="catalog.genres" className="grid gap-1">
            <p className="pb-1.5 text-[0.6875rem] font-black tracking-[0.12em] uppercase">
              <T k="catalog.explore" />
            </p>
            <GenreLink
              href={routes.books()}
              active={!genreSlug}
              label={<T k="catalog.allBooks" />}
            />
            {/* The two families fold (the filter groups' animation): open when you are
                inside one, closed on "All books", so the other filters stay in view. */}
            {tree.map((group) => {
              const inside =
                group.slug === genreSlug || group.children.some((c) => c.slug === genreSlug);
              return (
                <details
                  key={group.id}
                  data-filter-group=""
                  open={inside}
                  className="group/fam border-b border-ink/20"
                >
                  <summary className="flex h-9 cursor-pointer list-none items-baseline justify-between gap-3 pt-1.5 font-editorial text-[1.375rem] leading-tight italic focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
                    <GenreName slug={group.slug} name={group.name} />
                    <span className="flex items-center gap-2 font-sans text-xs text-ink-muted not-italic tabular-nums">
                      <span aria-hidden className="relative size-2.5 text-ink">
                        <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
                        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-[scale] duration-(--motion-standard) ease-page group-open/fam:scale-y-0" />
                      </span>
                    </span>
                  </summary>
                  <div data-filter-body="" className="grid pb-2">
                    <GenreLink
                      href={routes.genre(group.slug)}
                      active={group.slug === genreSlug}
                      label={
                        <span className="font-semibold">
                          <T k="catalog.all" /> <GenreName slug={group.slug} name={group.name} />
                        </span>
                      }
                    />
                    {group.children.map((child) => (
                      <GenreLink
                        key={child.id}
                        href={routes.genre(child.slug)}
                        active={child.slug === genreSlug}
                        label={<GenreName slug={child.slug} name={child.name} />}
                      />
                    ))}
                  </div>
                </details>
              );
            })}
          </Landmark>
          <FilterPanel facets={facets} />
        </Landmark>

        <div className="grid min-w-0 content-start gap-4">
          {/* Toolbar on a hairline: the live count, filters (phones) and sort; then the
              removable filter chips right above the grid they change (CHECKLIST §4.2). */}
          <div className="grid gap-3">
            {!genreSlug && <CatalogShelves />}
            <div
              data-catalog="tool"
              className="flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-ink/20 py-1.5"
            >
              <CatalogCount lang={lang} books={books} filtered={filtered} />
              <MobileFilters activeCount={activeCount} total={total} facets={facets} />
              <SortSelect
                curated={
                  books.catalog.source === "open-library" && books.catalog.matchingWorks === null
                }
              />
            </div>
            <CatalogChips
              lang={lang}
              basePath={basePath}
              searchParams={searchParams}
              facets={facets}
            />
            <CatalogSourceNote books={books} />
          </div>

          <PendingResults>
            {books.items.length > 0 ? (
              <BookGrid
                books={books.items}
                priorityCount={5}
                variant="editorial"
                // Columns follow the room a tile needs for a generous cover: 3 from 1024px
                // (beside the sidebar), 4 from 1280px, 5 from 1400px.
                className="gap-x-4 lg:max-xl:grid-cols-3 xl:max-[1399px]:grid-cols-4"
              />
            ) : (
              // ★ Nothing found, in the masthead's voice, with the real way out.
              <div className="grid justify-items-start gap-4 border-b border-ink/20 py-12">
                <p className="text-[clamp(2rem,1.2rem+2vw,3.25rem)] leading-[0.9] tracking-[-0.04em]">
                  <span className="block font-black uppercase">
                    <T k="catalog.nothing1" />
                  </span>
                  <em className="block font-editorial text-[1.08em] font-normal italic">
                    <T k="catalog.nothing2" />
                    <span className="text-vermilion">.</span>
                  </em>
                </p>
                <p className="max-w-md text-pretty text-ink-muted">
                  <T k={filtered ? "catalog.noMatchHint" : "catalog.emptyHint"} />
                </p>
                <Link
                  href={filtered ? basePath : routes.books()}
                  className="group/clear inline-flex h-11 items-center gap-2 border-2 border-ink bg-lime px-4 text-[0.8125rem] font-bold tracking-[0.02em] text-[#171714] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <T k={filtered ? "catalog.clearFilters" : "catalog.browseAll"} />
                  <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) group-hover/clear:translate-x-1" />
                </Link>
              </div>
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
      </div>
    </CatalogNavigationProvider>
  );
}

/**
 * One row of the genre index: name left, count right, 34px tall. Hover: a faint field and
 * the name slides 3px; the current genre sits on acid lime in rich black.
 */
function GenreLink({
  href,
  label,
  active,
  count,
}: {
  href: string;
  label: ReactNode;
  active: boolean;
  count?: number;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/g flex h-8 items-center justify-between gap-3 px-2.5 text-[0.875rem] text-ink",
        "transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-ink/5",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
        // The current genre: rich black with paper type, the one solid row in the index.
        "aria-[current=page]:bg-ink aria-[current=page]:font-semibold aria-[current=page]:text-paper aria-[current=page]:hover:bg-ink",
      )}
    >
      <span className="truncate transition-[translate] duration-(--motion-fast) ease-page group-hover/g:translate-x-[3px]">
        {label}
      </span>
      {count !== undefined && <span className="text-xs tabular-nums opacity-70">{count}</span>}
    </Link>
  );
}
