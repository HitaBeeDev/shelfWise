"use client";

import { useShopPathname } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { HERO_SEARCH_ID } from "./home/HomeSearch";
import { CATALOG_SEARCH_ID, isCatalogPath } from "./nav/catalog-search";
import { useSearchInView } from "./nav/search-in-view";
import { SearchBar } from "./SearchBar";

/**
 * The header's compact search. Hidden on /search, which has its own big box, and on the
 * sign-in / register / password pages, where it would only compete with the form. On the home
 * page and in the catalog it waits until the page's own search (the hero's, the
 * masthead's) has scrolled out of view, then comes in, so there is always one search box
 * in sight and never two. In the catalog the two boxes share what's typed (`syncKey`), so
 * a half-typed search follows the reader down the page and back.
 *
 * Coming in: 280ms, sliding down from above its slot and fading in; going: 200ms. While
 * hidden it is inert, so it never takes focus or a click.
 */
export function HeaderSearch({ className }: { className?: string }) {
  const pathname = useShopPathname();
  const home = pathname === "/";
  const catalog = isCatalogPath(pathname);
  const pageBoxVisible = useSearchInView(
    catalog ? CATALOG_SEARCH_ID : HERO_SEARCH_ID,
    home || catalog,
  );
  // /search has its own big box; the sign-in, register and password pages need none.
  if (pathname === "/search" || pathname.startsWith("/auth/")) return null;
  if (!home && !catalog) return <SearchBar className={className} />;
  return (
    <div
      inert={pageBoxVisible}
      aria-hidden={pageBoxVisible || undefined}
      className={cn(
        "w-full transition-[opacity,translate] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        pageBoxVisible
          ? "pointer-events-none -translate-y-3 opacity-0 duration-200"
          : "duration-[280ms]",
        className,
      )}
    >
      <SearchBar syncKey={catalog ? "catalog" : undefined} />
    </div>
  );
}
