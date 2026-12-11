"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

import { tabId } from "./tab-id";

/** The block under the names is one travelling element, so it's positioned by hand. */
export function useTabBlock(currentId: string, lists: unknown) {
  const rowRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLSpanElement>(null);

  const measure = useCallback(() => {
    const block = blockRef.current;
    const tab = rowRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(currentId))}`);
    if (!block || !tab) return;
    // Written to the element to avoid a re-render: a 1px block scaled to the tab's width.
    block.style.translate = `${tab.offsetLeft}px 0`;
    block.style.scale = `${tab.offsetWidth} 1`;
    block.style.opacity = "1";
    // Placed without travelling the first time; it glides from then on.
    if (!("placed" in block.dataset)) requestAnimationFrame(() => (block.dataset.placed = ""));
  }, [currentId]);

  useLayoutEffect(() => {
    measure();
    const tab = rowRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(currentId))}`);
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
    const ro = new ResizeObserver(measure);
    if (rowRef.current) {
      ro.observe(rowRef.current);
      for (const el of rowRef.current.querySelectorAll("[role=tab]")) ro.observe(el);
    }
    return () => ro.disconnect();
  }, [measure, lists, currentId]);

  return { rowRef, blockRef };
}
