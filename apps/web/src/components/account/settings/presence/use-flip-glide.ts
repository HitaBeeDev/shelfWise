"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { EASE, reducedMotion } from "@/lib/motion";

import { REFLOW_MS } from "./presence.constants";

const ITEMS = ":scope > [data-id]";

export function useFlipGlide(items: readonly unknown[]) {
  const listRef = useRef<HTMLUListElement>(null);
  const places = useRef(new Map<string, { x: number; y: number }>());

  useLayoutEffect(() => {
    const next = new Map<string, { x: number; y: number }>();
    for (const el of listRef.current?.querySelectorAll<HTMLElement>(ITEMS) ?? []) {
      const id = el.dataset.id ?? "";
      const at = { x: el.offsetLeft, y: el.offsetTop };
      const was = places.current.get(id);
      if (was && (was.x !== at.x || was.y !== at.y) && !reducedMotion()) {
        el.animate([{ translate: `${was.x - at.x}px ${was.y - at.y}px` }, { translate: "0 0" }], {
          duration: REFLOW_MS,
          easing: EASE,
        });
      }
      next.set(id, at);
    }
    places.current = next;
  }, [items]);

  const hasItems = items.length > 0;
  // Re-measure on resize so the next glide doesn't start from stale positions.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      for (const el of list.querySelectorAll<HTMLElement>(ITEMS)) {
        places.current.set(el.dataset.id ?? "", { x: el.offsetLeft, y: el.offsetTop });
      }
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [hasItems]);

  return listRef;
}
