"use client";

import { useLayoutEffect } from "react";

/**
 * While it is open the page can't scroll. The scrollbar's width goes on as padding, so
 * nothing behind the drawer moves sideways, and the sheet still reaches the window's edge.
 * A layout effect: it measures before the dialog opens (the body's has-[dialog[open]]
 * lock would already have taken the scrollbar away).
 */
export function useScrollLock(open: boolean) {
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const bar = window.innerWidth - root.clientWidth;
    const before = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    root.style.overflow = "hidden";
    if (bar > 0) root.style.paddingRight = `${bar}px`;
    return () => {
      root.style.overflow = before.overflow;
      root.style.paddingRight = before.paddingRight;
    };
  }, [open]);
}
