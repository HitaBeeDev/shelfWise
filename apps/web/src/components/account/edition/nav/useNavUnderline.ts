"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * The underline is a single element that travels with pointer or focus, so it's positioned
 * by hand rather than per link.
 */
export function useNavUnderline(target: string | undefined) {
  const rowRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLLIElement>(null);

  const measure = useCallback(() => {
    const bar = barRef.current;
    const el = rowRef.current?.querySelector<HTMLElement>(`[data-href="${target}"]`);
    if (!bar) return;
    // Written to the element to avoid a re-render; 12px is the links' own padding.
    bar.style.opacity = el ? "1" : "0";
    if (el) {
      bar.style.translate = `${el.offsetLeft + 12}px 0`;
      bar.style.scale = `${Math.max(el.offsetWidth - 24, 0)} 1`;
      // Placed without travelling the first time; it glides from then on.
      if (!("placed" in bar.dataset)) requestAnimationFrame(() => (bar.dataset.placed = ""));
    }
  }, [target]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (rowRef.current) ro.observe(rowRef.current);
    return () => ro.disconnect();
  }, [measure]);

  return { rowRef, barRef };
}
