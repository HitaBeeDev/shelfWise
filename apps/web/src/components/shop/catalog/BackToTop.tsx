"use client";

import { useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { Arrow } from "../home/Arrow";

/**
 * ★ Back to the top of a long catalog, from 1024px: a 40px paper square with a thin ink
 * frame and an upward arrow, in the page's right margin (outside the book grid, so it
 * never sits on a purchase button). It appears once the reader is well down the page:
 * past one screen, and at least 700px; a zero-size marker at that depth is watched by an
 * IntersectionObserver, so there is no scroll listener. In: 220ms, rising 8px. Hover:
 * rich black with an ivory arrow that lifts 3px (180ms). Smooth scroll to the top, or a
 * jump with reduced motion; focus goes to the page's first heading, so a keyboard reader
 * continues from the top too.
 */
export function BackToTop() {
  const t = useT();
  const marker = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = marker.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setShown(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const toTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  };

  return (
    <>
      <div
        ref={marker}
        aria-hidden
        className="pointer-events-none absolute top-[max(700px,100dvh)] left-0 size-px"
      />
      <button
        type="button"
        onClick={toTop}
        aria-label={t("catalog.backToTop")}
        inert={!shown}
        className={cn(
          "group/top fixed right-[max(0.375rem,calc((100vw-var(--container-shell))/2+0.5rem))] bottom-6 z-20 hidden size-10 place-items-center border border-ink bg-paper text-ink lg:grid",
          "transition-[opacity,translate,background-color,color] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          "hover:bg-ink hover:text-paper hover:duration-[180ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
          shown
            ? "duration-[220ms]"
            : "pointer-events-none translate-y-2 opacity-0 duration-[180ms]",
        )}
      >
        <Arrow className="size-3.5 -rotate-90 transition-[translate] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/top:-translate-y-[3px]" />
      </button>
    </>
  );
}
