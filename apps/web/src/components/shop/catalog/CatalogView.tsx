import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { BookGrid } from "@/components/shop/BookGrid";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Reveal } from "@/components/ui/Reveal";
import { GenreName, Landmark, Link, T } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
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

import { CatalogChips } from "./CatalogChips";
import { CatalogNavigationProvider, PendingResults } from "./CatalogNavigation";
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

  const basePath = genreSlug ? routes.genre(genreSlug) : routes.books();
  const filtered = hasActiveFilters(searchParams);
  const activeCount = FILTER_KEYS.filter((k) => searchParams[k] !== undefined).length;
  const { page, totalPages, totalItems } = books.pageInfo;

  return (
    <CatalogNavigationProvider>
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[15rem_1fr]">
        <Landmark
          as="aside"
          labelKey="catalog.sidebar"
          className="hidden lg:grid lg:content-start lg:gap-8"
        >
          <Landmark labelKey="catalog.genres" className="grid gap-1">
            <p className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
              <T k="catalog.genres" />
            </p>
            <GenreLink
              href={routes.books()}
              active={!genreSlug}
              label={<T k="catalog.allBooks" />}
            />
            {tree.map((parent) => (
              <div key={parent.id} className="grid gap-0.5">
                <GenreLink
                  href={routes.genre(parent.slug)}
                  active={parent.slug === genreSlug}
                  label={<GenreName slug={parent.slug} name={parent.name} />}
                  count={parent.bookCount}
                />
                {parent.children.map((child) => (
                  <GenreLink
                    key={child.id}
                    href={routes.genre(child.slug)}
                    active={child.slug === genreSlug}
                    label={<GenreName slug={child.slug} name={child.name} />}
                    count={child.bookCount}
                    nested
                  />
                ))}
              </div>
            ))}
          </Landmark>
          <FilterPanel facets={facets} />
        </Landmark>

        <div className="grid content-start gap-6">
          <header className="grid gap-4">
            <div className="grid gap-1">
              <h1 className="font-serif text-4xl tracking-tight">
                {genre ? (
                  <GenreName slug={genre.slug} name={genre.name} />
                ) : (
                  <T k="catalog.allBooks" />
                )}
              </h1>
              <p className="text-sm text-ink-muted" aria-live="polite">
                <T
                  k={totalItems === 1 ? "catalog.count.one" : "catalog.count.other"}
                  vars={{ count: totalItems }}
                />
                {filtered && (
                  <T k={totalItems === 1 ? "catalog.matchFilter.one" : "catalog.matchFilters"} />
                )}
              </p>
            </div>
            <CatalogChips
              lang={lang}
              basePath={basePath}
              searchParams={searchParams}
              facets={facets}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <MobileFilters activeCount={activeCount} total={totalItems} facets={facets} />
              <div className="ml-auto">
                <SortSelect />
              </div>
            </div>
          </header>

          <PendingResults>
            {books.items.length > 0 ? (
              <Reveal>
                <BookGrid books={books.items} priorityCount={4} />
              </Reveal>
            ) : (
              <EmptyState
                title={<T k={filtered ? "catalog.noMatch" : "catalog.empty"} />}
                description={<T k={filtered ? "catalog.noMatchHint" : "catalog.emptyHint"} />}
                action={
                  <Link
                    href={filtered ? basePath : routes.books()}
                    className={buttonClasses({ variant: "secondary" })}
                  >
                    <T k={filtered ? "catalog.clearFilters" : "catalog.browseAll"} />
                  </Link>
                }
              />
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

function GenreLink({
  href,
  label,
  active,
  count,
  nested,
}: {
  href: string;
  label: ReactNode;
  active: boolean;
  count?: number;
  nested?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center justify-between rounded-sm px-2 py-1 text-sm text-ink hover:bg-surface-sunken",
        "focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-ink aria-[current=page]:text-paper",
        nested && "pl-5 text-ink-muted",
      )}
    >
      <span>{label}</span>
      {count !== undefined && <span className="text-xs tabular-nums opacity-70">{count}</span>}
    </Link>
  );
}
