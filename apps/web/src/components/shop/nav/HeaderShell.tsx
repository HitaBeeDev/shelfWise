"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/** Scrolled past this, the header may tuck away while reading downwards. */
const HIDE_AFTER = 160;
/** Ignore jitter smaller than this (px) when reading the scroll direction. */
const DELTA = 6;

/**
 * The sticky header's frame. At the top it sits on the page itself; once the page
 * scrolls it turns compact (an ivory surface, a hairline and a slightly smaller logo,
 * scaled so the height never changes). Reading downwards it slides away; any scroll up
 * brings it straight back. It never hides while one of its menus is open or keyboard
 * focus is inside it, and under reduced motion it simply stays.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      const header = ref.current;
      const busy =
        !!header?.contains(document.activeElement) && document.activeElement !== document.body;
      const menuOpen = !!header?.querySelector("[aria-expanded='true']");
      if (Math.abs(y - last) < DELTA) return;
      setHidden(!reduced.matches && !busy && !menuOpen && y > last && y > HIDE_AFTER);
      last = y;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      ref={ref}
      data-scrolled={scrolled || undefined}
      data-hidden={hidden || undefined}
      // Focus arriving (a Tab from the page) always brings it back.
      onFocusCapture={() => setHidden(false)}
      className={cn(
        "group/header sticky top-0 z-30 border-b border-transparent bg-paper",
        "transition-[background-color,border-color,box-shadow,translate] duration-(--motion-drawer) ease-page",
        "data-scrolled:border-line data-scrolled:bg-surface/95 data-scrolled:backdrop-blur-sm",
        "data-hidden:-translate-y-full",
      )}
    >
      {children}
    </header>
  );
}
