"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { cn } from "@/lib/utils";

import { isCatalogPath } from "./catalog-search";

/** Scrolled past this, the header may tuck away while reading downwards. */
const HIDE_AFTER = 160;
/** Ignore jitter smaller than this (px) when reading the scroll direction. */
const DELTA = 6;

/**
 * Never hides while a menu is open or focus is inside it. In the desktop catalog it stays
 * put so search is one click away down a long list; phones keep the tuck-away header so a
 * small screen isn't half sticky chrome.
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
