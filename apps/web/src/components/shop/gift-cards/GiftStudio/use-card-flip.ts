"use client";

import { useLayoutEffect, useRef } from "react";

import { EASE } from "@/lib/motion";

import type { Stage } from "./GiftStudio.types";
import { reduced } from "./reduced";

/** The one card moves between places (FLIP) when the step changes; it's never rebuilt. */
export function useCardFlip(stage: Stage) {
  const cardRef = useRef<HTMLDivElement>(null);
  const flipFrom = useRef<DOMRect | null>(null);

  useLayoutEffect(() => {
    const el = cardRef.current;
    const first = flipFrom.current;
    flipFrom.current = null;
    if (!el || !first || reduced()) return;
    const last = el.getBoundingClientRect();
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const s = first.width / last.width;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.01) return;
    el.animate(
      [
        { transformOrigin: "top left", transform: `translate(${dx}px, ${dy}px) scale(${s})` },
        { transformOrigin: "top left", transform: "none" },
      ],
      { duration: 520, easing: EASE },
    );
  }, [stage]);

  const rememberCardPlace = () => {
    flipFrom.current = cardRef.current?.getBoundingClientRect() ?? null;
  };

  return { cardRef, rememberCardPlace };
}
