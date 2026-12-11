"use client";

import type { CatalogShelf } from "@shelfwise/shared";
import { type RefObject, useLayoutEffect, useState } from "react";

import { keyOf } from "./key-of";

/** Where the ink block sits: under the active tab, following it as it resizes. */
export function useShelfBlock(
  list: RefObject<HTMLUListElement | null>,
  active: CatalogShelf | null,
) {
  const [block, setBlock] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const tab = list.current?.querySelector<HTMLElement>(
      `[data-shelf="${keyOf(active)}"]`,
    )?.parentElement;
    if (!tab) return;
    const place = () => setBlock({ left: tab.offsetLeft, width: tab.offsetWidth });
    place();
    // On phones the row scrolls: bring the tab into it, never the page.
    const row = list.current?.parentElement;
    if (
      row &&
      (tab.offsetLeft < row.scrollLeft ||
        tab.offsetLeft + tab.offsetWidth > row.scrollLeft + row.clientWidth)
    )
      row.scrollTo({ left: tab.offsetLeft - 16 });
    const observer = new ResizeObserver(place);
    observer.observe(tab);
    return () => observer.disconnect();
  }, [active, list]);
  return block;
}
