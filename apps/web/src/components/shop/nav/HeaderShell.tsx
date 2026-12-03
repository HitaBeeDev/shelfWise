"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { useShopPathname } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { isCatalogPath } from "./catalog-search";

/** Scrolled past this, the header may tuck away while reading downwards. */
const HIDE_AFTER = 160;
/** Ignore jitter smaller than this (px) when reading the scroll direction. */
const DELTA = 6;

/**
 * The sticky header's frame. At the top it sits on the page itself; once the page
 * scrolls it turns compact (a black rule under it and a slightly smaller wordmark,
 * scaled so the height never changes). Reading downwards it slides away; any scroll up
 * brings it straight back. It never hides while one of its menus is open or keyboard
 * focus is inside it, and under reduced motion it simply stays.
 *
 * In the catalog on desktop (from 1024px) it stays put instead: once the masthead's search
 * has scrolled away, the header's own search takes its place (HeaderSearch), so searching
 * is one click away anywhere down a long list of books. Phones keep the tuck-away
 * header, so a small screen isn't half sticky chrome.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const catalog = isCatalogPath(useShopPathname());

  useEffect(() => {
    let last = window.scrollY;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 1024px)");
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      const header = ref.current;
      const busy =
        !!header?.contains(document.activeElement) && document.activeElement !== document.body;
      const menuOpen = !!header?.querySelector("[aria-expanded='true']");
      if (catalog && desktop.matches) {
        setHidden(false);
        last = y;
        return;
      }
      if (Math.abs(y - last) < DELTA) return;
      setHidden(!reduced.matches && !busy && !menuOpen && y > last && y > HIDE_AFTER);
      last = y;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [catalog]);

  return (
    <header
      ref={ref}
      data-scrolled={scrolled || undefined}
      data-hidden={hidden || undefined}
      // Focus arriving (a Tab from the page) always brings it back.
      onFocusCapture={() => setHidden(false)}
      className={cn(
        "group/header sticky top-0 z-30 border-b-2 border-transparent bg-paper",
        "transition-[background-color,border-color,box-shadow,translate] duration-(--motion-drawer) ease-page",
        "data-scrolled:border-ink data-scrolled:bg-paper",
        "data-hidden:-translate-y-full",
      )}
    >
      {children}
    </header>
  );
}
