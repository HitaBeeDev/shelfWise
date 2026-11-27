"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { usePrefersReducedMotion } from "@/lib/use-motion-preferences";
import { cn } from "@/lib/utils";

/** What rises into view: list items (book cards, tiles) and anything marked `data-reveal-item`. */
const ITEMS = "ul > li, [data-reveal-item]";
/** Gap between items that come into view together, so a row arrives left to right. */
const STAGGER_MS = 60;

/**
 * Scroll reveal: items below the fold wait, slightly lowered and transparent, and rise
 * into place as they scroll into view, a row at a time. Nothing above the fold moves
 * (it is already on screen when this runs), the server HTML is fully visible (no flash
 * if scripts fail), items that stream in later (Suspense) are picked up too, and reduced
 * motion turns it off entirely.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const root = ref.current;
    if (reduced || !root) return;

    const io = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.style.transitionDelay = `${order++ * STAGGER_MS}ms`;
          el.dataset.reveal = "shown";
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    const seen = new WeakSet<Element>();
    const pick = () => {
      const fold = window.innerHeight * 0.92;
      for (const el of root.querySelectorAll<HTMLElement>(ITEMS)) {
        if (seen.has(el)) continue;
        seen.add(el);
        // Already on screen: leave it be. Below the fold: wait for it.
        if (el.getBoundingClientRect().top < fold) continue;
        el.dataset.reveal = "hidden";
        io.observe(el);
      }
    };
    pick();
    const mutations = new MutationObserver(pick);
    mutations.observe(root, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      io.disconnect();
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={cn(
        "[&_[data-reveal]]:transition-[opacity,translate] [&_[data-reveal]]:duration-500 [&_[data-reveal]]:ease-emphasis",
        "[&_[data-reveal=hidden]]:translate-y-6 [&_[data-reveal=hidden]]:opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
