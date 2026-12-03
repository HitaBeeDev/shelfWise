"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/**
 * ★ The Shelfwise eye, small, as the search overlay's mark ("Stay curious."): an almond
 * outline, an ink iris and the headline's vermilion full stop as pupil. Decorative.
 *
 * It reacts only to the search itself: revealed left to right through a mask when the
 * overlay opens (300ms), the iris glances 2.5px toward the words while there is something
 * typed (180ms) and drifts back when the box is cleared, and it blinks once (180ms) each
 * time a new set of results lands. Nothing loops; with reduced motion it simply shows.
 */
export function SearchEye({
  looking,
  results,
  className,
}: {
  /** Something is typed: the iris looks toward it. */
  looking: boolean;
  /** Changes when new results land: one blink. */
  results: unknown;
  className?: string;
}) {
  const lid = useRef<SVGGElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!results || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lid.current?.animate([{ scale: "1 1" }, { scale: "1 0.08" }, { scale: "1 1" }], {
      duration: 180,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  }, [results]);

  return (
    <svg
      aria-hidden
      viewBox="0 0 32 20"
      className={cn(
        "h-[1.125rem] w-7 shrink-0 overflow-visible",
        "transition-[clip-path] duration-[300ms] ease-page [clip-path:inset(-2px_-2px_-2px_-2px)] starting:[clip-path:inset(-2px_100%_-2px_-2px)]",
        className,
      )}
    >
      <g ref={lid} className="origin-center [transform-box:fill-box]">
        <path d="M2 10Q16 -2 30 10Q16 22 2 10Z" fill="var(--color-paper)" />
        <g
          className={cn(
            "transition-[translate] duration-(--motion-fast) ease-page",
            looking ? "translate-x-[2.5px]" : "translate-x-0",
          )}
        >
          <circle cx="16" cy="10" r="5.2" fill="var(--color-ink)" />
          <circle cx="16" cy="10" r="2.3" fill="var(--color-vermilion)" />
        </g>
        <path
          d="M2 10Q16 -2 30 10Q16 22 2 10Z"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
      </g>
    </svg>
  );
}
