import Link from "next/link";
import { notFound } from "next/navigation";

import { BookGrid } from "@/components/shop/BookGrid";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import {
  type CatalogSearchParams,
  hasActiveFilters,
  toBookListQuery,
  withParams,
} from "@/lib/catalog-params";
import { routes } from "@/lib/routes";
import { getBooks, getGenreTree } from "@/lib/server-api";
import { cn } from "@/lib/utils";

import { CatalogNavigationProvider, PendingResults } from "./CatalogNavigation";
import { FilterPanel } from "./FilterPanel";
import { MobileFilters } from "./MobileFilters";
import { SortSelect } from "./SortSelect";

const FILTER_KEYS = [
  "priceMin",
  "priceMax",
  "format",
  "language",
  "pagesMin",
  "pagesMax",
  "after",
  "rating",
  "inStock",
  "award",
];

interface CatalogViewProps {
  /** Undefined = all books. */
  genreSlug?: string;
  searchParams: CatalogSearchParams;
}

/**
 * The whole catalog for one genre (or all books). Server-rendered from the URL, so every
 * filter combination is a real, shareable, crawlable page.
 */
export async function CatalogView({ genreSlug, searchParams }: CatalogViewProps) {
  const [tree, books] = await Promise.all([
    getGenreTree(),
    getBooks(toBookListQuery(searchParams, genreSlug)),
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
        <aside className="hidden lg:grid lg:content-start lg:gap-8" aria-label="Genres and filters">
          <nav aria-label="Genres" className="grid gap-1">
            <p className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
              Genres
            </p>
            <GenreLink href={routes.books()} active={!genreSlug} label="All books" />
            {tree.map((parent) => (
              <div key={parent.id} className="grid gap-0.5">
                <GenreLink
                  href={routes.genre(parent.slug)}
                  active={parent.slug === genreSlug}
                  label={parent.name}
                  count={parent.bookCount}
                />
                {parent.children.map((child) => (
                  <GenreLink
                    key={child.id}
                    href={routes.genre(child.slug)}
                    active={child.slug === genreSlug}
                    label={child.name}
                    count={child.bookCount}
                    nested
                  />
                ))}
              </div>
            ))}
          </nav>
          <FilterPanel />
        </aside>

        <div className="grid content-start gap-6">
          <header className="grid gap-4">
            <div className="grid gap-1">
              <h1 className="font-serif text-4xl tracking-tight">{genre?.name ?? "All books"}</h1>
              <p className="text-sm text-ink-muted" aria-live="polite">
                {totalItems} {totalItems === 1 ? "book" : "books"}
                {filtered ? " match your filters" : ""}
                {filtered && (
                  <>
                    {" · "}
                    <Link
                      href={basePath}
                      className="text-accent underline-offset-4 hover:underline"
                    >
                      Clear filters
                    </Link>
                  </>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <MobileFilters activeCount={activeCount} total={totalItems} />
              <div className="ml-auto">
                <SortSelect />
              </div>
            </div>
          </header>

          <PendingResults>
            {books.items.length > 0 ? (
              <BookGrid books={books.items} priorityCount={4} />
            ) : (
              <EmptyState
                title={filtered ? "No books match these filters" : "No books here yet"}
                description={
                  filtered
                    ? "Try a wider price range or another format. Or describe what you want and let search find it."
                    : "This shelf is still empty. Have a look around the rest of the shop."
                }
                action={
                  <Link
                    href={filtered ? basePath : routes.books()}
                    className={buttonClasses({ variant: "secondary" })}
                  >
                    {filtered ? "Clear filters" : "Browse all books"}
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
  label: string;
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
