"use client";

import { useEffect, useId, useRef } from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { HERO_SEARCH_ID } from "./HomeSearch";

/** The ring's circumference at r=76, so the words close the circle exactly. */
const RING = 2 * Math.PI * 76;

/**
 * ★ The Shelfwise emblem: an acid-lime seal between the statement and the search. A heavy
 * grotesk ring ("Stay curious ✶ Read differently") around an almond eye whose pupil is the
 * headline's vermilion full stop. Decorative (the words repeat the headline).
 *
 * It only moves when the reader does: the pupil follows the pointer a few pixels and the
 * ring turns a few degrees with it (eased, CSS); when the search box takes focus the eye
 * looks toward it and the ring turns a quarter. Nothing loops. With reduced motion, or on
 * touch screens, it stays still. Pointer reads are batched into one frame and written as
 * CSS variables, so React never re-renders for them.
 */
export function CuriousEye({ className }: { className?: string }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const pathId = useId();
  const clipId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)");
    if (still.matches) return;

    let frame = 0;
    let px = 0;
    let py = 0;
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (el.dataset.searching !== undefined) return;
        const r = el.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2);
        const dy = py - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        // Close by, the pupil travels further; it never leaves the iris.
        const reach = Math.min(1, d / 420);
        el.style.setProperty("--look-x", `${((dx / d) * reach * 9).toFixed(2)}px`);
        el.style.setProperty("--look-y", `${((dy / d) * reach * 5).toFixed(2)}px`);
        el.style.setProperty("--turn", `${((dx / window.innerWidth) * 28).toFixed(2)}deg`);
      });
    };

    const search = document.getElementById(HERO_SEARCH_ID);
    const onFocusIn = () => {
      el.dataset.searching = "";
      el.style.setProperty("--look-x", "9px");
      el.style.setProperty("--look-y", "1px");
    };
    const onFocusOut = (e: FocusEvent) => {
      if (search?.contains(e.relatedTarget as Node | null)) return;
      delete el.dataset.searching;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    search?.addEventListener("focusin", onFocusIn);
    search?.addEventListener("focusout", onFocusOut);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      search?.removeEventListener("focusin", onFocusIn);
      search?.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  const words = t("home.emblem.ring");

  return (
    <div
      ref={ref}
      aria-hidden
      data-emblem=""
      className={cn(
        "group/eye aspect-square select-none [--look-x:0px] [--look-y:0px] [--turn:0deg]",
        className,
      )}
    >
      <svg viewBox="0 0 200 200" className="size-full overflow-visible">
        <defs>
          <path id={pathId} d="M100 24a76 76 0 1 1 0 152a76 76 0 1 1 0-152" />
          <clipPath id={clipId}>
            <path d="M54 100Q100 58 146 100Q100 142 54 100Z" />
          </clipPath>
        </defs>

        {/* The seal: a lime disc, a hairline inside the words. */}
        <circle cx="100" cy="100" r="98" fill="var(--color-lime)" />
        <circle cx="100" cy="100" r="61" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" />

        {/* The ring of words: turns with the pointer, a quarter more while searching. */}
        <g className="origin-center [transform:rotate(var(--turn))] transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] [transform-box:view-box] group-data-searching/eye:[transform:rotate(calc(var(--turn)+90deg))] motion-reduce:transition-none">
          <text
            fill="var(--color-ink)"
            className="font-sans text-[15.5px] font-black tracking-[0.06em] uppercase"
            textLength={RING - 6}
            lengthAdjust="spacing"
          >
            <textPath href={`#${pathId}`}>{words}</textPath>
          </text>
        </g>

        {/* The eye: an almond outline, a black iris, the vermilion full stop as pupil. */}
        <g clipPath={`url(#${clipId})`}>
          <rect x="50" y="56" width="100" height="88" fill="var(--color-paper)" />
          <g className="[transform:translate(var(--look-x),var(--look-y))] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
            <circle cx="100" cy="100" r="19" fill="var(--color-ink)" />
            <circle cx="100" cy="100" r="8.5" fill="var(--color-vermilion)" />
          </g>
        </g>
        <path
          d="M54 100Q100 58 146 100Q100 142 54 100Z"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="5"
          strokeLinejoin="miter"
        />
      </svg>
    </div>
  );
}
