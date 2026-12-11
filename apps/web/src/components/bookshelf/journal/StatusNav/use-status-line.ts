"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

import type { JournalView } from "../journal/journal.types";
import { viewTabId } from "./view-tab-id";

/** The vermilion line under the chosen tab, set on the element so it glides without a render. */
export function useStatusLine(view: JournalView) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const measure = useCallback(() => {
    const line = lineRef.current;
    const tab = document.getElementById(viewTabId(view));
    if (!line || !tab) return;
    line.style.translate = `${tab.offsetLeft}px ${tab.offsetTop + tab.offsetHeight - 2}px`;
    line.style.scale = `${tab.offsetWidth} 1`;
    line.style.opacity = "1";
    if (!("placed" in line.dataset)) requestAnimationFrame(() => (line.dataset.placed = ""));
  }, [view]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (rootRef.current) ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, [measure]);

  return { rootRef, lineRef };
}
