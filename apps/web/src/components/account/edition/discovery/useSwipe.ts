"use client";

import { type PointerEvent, useRef } from "react";

import { SWIPE } from "./discovery.constants";
import type { Direction } from "./discovery.types";

export function useSwipe(onSwipe: (direction: Direction) => void) {
  const swipeFrom = useRef<number | null>(null);
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType !== "mouse") swipeFrom.current = e.clientX;
    },
    onPointerUp: (e: PointerEvent) => {
      const from = swipeFrom.current;
      swipeFrom.current = null;
      if (from === null) return;
      const dx = e.clientX - from;
      if (Math.abs(dx) >= SWIPE) onSwipe(dx < 0 ? "next" : "prev");
    },
    onPointerCancel: () => (swipeFrom.current = null),
  };
}
