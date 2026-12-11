"use client";

import { useEffect } from "react";

export const ENTERED_AFTER_MS = 1100;

export function useEnteredOnce() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.entered !== undefined) return;
    const timer = window.setTimeout(() => {
      root.dataset.entered = "";
    }, ENTERED_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
}
