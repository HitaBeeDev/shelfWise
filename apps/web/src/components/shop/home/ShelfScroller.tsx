"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { cn } from "@/lib/utils";

/**
 * A horizontal shelf of cards: native scrolling (touch, trackpad, Shift+wheel and the
 * keyboard all work) with snap points, plus previous / next buttons that move one
 * screenful. The buttons disable at either end. Smooth scrolling follows reduced motion.
 */
export function ShelfScroller({
  labelKey,
  children,
}: {
  labelKey: MessageKey;
  children: ReactNode;
}) {
  const t = useT();
  const label = t(labelKey);
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const update = () =>
      setEdges({
        start: list.scrollLeft <= 4,
        end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 4,
      });
    update();
    list.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      list.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const move = (direction: 1 | -1) => {
    const list = ref.current;
    if (!list) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({
      left: direction * list.clientWidth * 0.9,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="grid gap-4">
      <div className="flex justify-end gap-2">
        {([-1, 1] as const).map((direction) => (
          <button
            key={direction}
            type="button"
            onClick={() => move(direction)}
            disabled={direction === -1 ? edges.start : edges.end}
            aria-label={direction === -1 ? t("scroller.prev") : t("scroller.next")}
            className={cn(
              "grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-ink",
              "transition-[background-color,border-color,opacity,scale] duration-(--motion-press) active:scale-95",
              "hover:border-ink disabled:pointer-events-none disabled:opacity-35",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            )}
          >
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className={cn("size-4", direction === -1 && "rotate-180")}
            >
              <path
                d="M6 3l5 5-5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ))}
      </div>
      <ul
        ref={ref}
        aria-label={label}
        className={cn(
          "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "*:w-[44%] *:shrink-0 *:snap-start sm:*:w-[30%] md:*:w-[23%] lg:*:w-[18%] xl:*:w-[15.5%]",
        )}
      >
        {children}
      </ul>
    </div>
  );
}
