"use client";

import { useEffect, useRef } from "react";

import { WIDE } from "./BookGallery.constants";

/** The most the details give up, step by step, before they would overflow (see `useFit`). */
export const FIT_STEPS = 5;

/**
 * Measured, not guessed: while the details are taller than the column, secondary lines
 * give way in order. Title, author, price, wishlist and the button always stay.
 */
export function useFit(on: boolean) {
  const column = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = column.current;
    const inner = content.current;
    // On phones and tablets every panel is open, so every panel fits its own details.
    if (!el || !inner || (!on && window.matchMedia(WIDE).matches)) return;
    const fit = () => {
      let step = 0;
      el.dataset.fit = "0";
      while (inner.offsetHeight > el.clientHeight + 1 && step < FIT_STEPS) {
        el.dataset.fit = String(++step);
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [on]);
  return { column, content };
}
