"use client";

import { type RefObject, useLayoutEffect } from "react";

/**
 * Measured as it opens, before paint: the panel moves left by what would overflow (16px
 * margin kept), set on the element so the reveal is not re-rendered.
 */
export function useKeepInView(
  open: boolean,
  enabled: boolean,
  panelRef: RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !enabled || !panel) return;
    panel.style.marginLeft = "0px";
    const over = panel.getBoundingClientRect().right - (document.documentElement.clientWidth - 16);
    panel.style.marginLeft = over > 0 ? `${-Math.ceil(over)}px` : "0px";
  }, [open, enabled, panelRef]);
}
