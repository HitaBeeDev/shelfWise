"use client";

import { useEffect, useState } from "react";

import { useShopPathname } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { HERO_SEARCH_ID } from "./home/HomeSearch";
import { SearchBar } from "./SearchBar";

/**
 * The header's compact search. Hidden on /search and in the catalog (/books, /books/…),
 * which have their own boxes. On the home
 * page it waits until the hero's search has scrolled out of view, then fades in, so there
 * is always one search box in sight and never two.
 */
export function HeaderSearch({ className }: { className?: string }) {
  const pathname = useShopPathname();
  const home = pathname === "/";
  const heroVisible = useHeroSearchVisible(home);
  // /search has its own big box; the catalog has one in its masthead.
  if (pathname === "/search" || pathname === "/books" || pathname.startsWith("/books/"))
    return null;
  if (!home) return <SearchBar className={className} />;
  return (
    <div
      inert={heroVisible}
      className={cn(
        "w-full transition-[opacity,translate] duration-(--motion-menu) ease-emphasis",
        heroVisible && "pointer-events-none -translate-y-1 opacity-0",
        className,
      )}
    >
      <SearchBar />
    </div>
  );
}

/** True while the hero's search box is on screen (and before it has been measured). */
function useHeroSearchVisible(watch: boolean) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!watch) return;
    // The sticky header covers the top 72px: a box behind it no longer counts as visible.
    const intersection = new IntersectionObserver(
      ([entry]) => setVisible(entry?.isIntersecting ?? true),
      { rootMargin: "-72px 0px 0px 0px" },
    );
    // The hero streams in (skeleton first, then the real one): follow whichever box is there.
    let observed: Element | null = null;
    const attach = () => {
      const target = document.getElementById(HERO_SEARCH_ID);
      if (target === observed) return;
      if (observed) intersection.unobserve(observed);
      observed = target;
      if (target) intersection.observe(target);
    };
    attach();
    const mutations = new MutationObserver(attach);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      intersection.disconnect();
    };
  }, [watch]);
  return visible;
}
