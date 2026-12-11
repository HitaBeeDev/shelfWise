import type { CatalogFacets, GenreTree } from "@shelfwise/shared";

import { Landmark } from "@/i18n/client/Landmark";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { FilterPanel } from "../FilterPanel/FilterPanel";
import { ActiveFiltersBar } from "./ActiveFiltersBar";
import { GenreFamily } from "./GenreFamily";
import { GenreLink } from "./GenreLink";

interface CatalogSidebarProps {
  tree: GenreTree;
  genreSlug: string | undefined;
  facets: CatalogFacets;
  activeCount: number;
  clearHref: string;
}

/**
 * Sticky from 1024px: it stays beside the books all the way down, under the pinned header
 * (72px) with 16px to spare, and scrolls on its own (thin rule of a scrollbar) when open
 * filter groups are taller than the window. Its grid area ends with the results, so it
 * stops before the footer by itself. The -mx/px pair keeps its width while giving focus
 * rings room inside the scroll box.
 */
export function CatalogSidebar({
  tree,
  genreSlug,
  facets,
  activeCount,
  clearHref,
}: CatalogSidebarProps) {
  return (
    <Landmark
      as="aside"
      labelKey="catalog.sidebar"
      data-catalog="side"
      className="hidden lg:sticky lg:top-[5.5rem] lg:-mx-2 lg:grid lg:max-h-[calc(100dvh-6.5rem)] lg:[scrollbar-width:thin] lg:[scrollbar-color:color-mix(in_srgb,var(--color-ink),transparent_75%)_transparent] lg:content-start lg:gap-6 lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:px-2 lg:pb-2"
    >
      <ActiveFiltersBar count={activeCount} clearHref={clearHref} />
      {/* The genres as an editorial index: the two families in italic serif, their
          genres in plain rows, the current one on lime. No counts: the shelves are
          Open Library's (D11), whose per-genre totals would cost a request each. */}
      <Landmark labelKey="catalog.genres" className="grid gap-1">
        <p className="pb-1.5 text-[0.6875rem] font-black tracking-[0.12em] uppercase">
          <T k="catalog.explore" />
        </p>
        <GenreLink href={routes.books()} active={!genreSlug} label={<T k="catalog.allBooks" />} />
        {tree.map((group) => (
          <GenreFamily key={group.id} group={group} genreSlug={genreSlug} />
        ))}
      </Landmark>
      <FilterPanel facets={facets} />
    </Landmark>
  );
}
