"use client";

import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { cn } from "@/lib/utils";

import { HERO_SEARCH_ID } from "./home/HomeSearch";
import { CATALOG_SEARCH_ID, isCatalogPath } from "./nav/catalog-search";
import { useSearchInView } from "./nav/search-in-view";
import { SearchBar } from "./SearchBar/SearchBar";

/**
 * Waits until the page's own search box has scrolled away, so there's always one box in
 * sight and never two. While hidden it is inert.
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
