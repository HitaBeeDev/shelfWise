"use client";

import { type ReactNode, useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * The sticky header's frame. Once the page scrolls it turns compact: an opaque surface, a
 * hairline shadow and a slightly smaller logo (scaled, not resized), so the height never
 * changes and nothing under it jumps.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      data-scrolled={scrolled || undefined}
      className={cn(
        "group/header sticky top-0 z-30 border-b border-transparent bg-paper",
        "transition-[background-color,border-color,box-shadow] duration-(--motion-hover) ease-page",
        "data-scrolled:border-line data-scrolled:bg-surface data-scrolled:shadow-[0_1px_12px_rgb(var(--shadow-color)/0.06)]",
      )}
    >
      {children}
    </header>
  );
}
