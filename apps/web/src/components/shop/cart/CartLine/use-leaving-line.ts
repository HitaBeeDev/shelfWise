"use client";

import { useState } from "react";

const FADE_MS = 140;
const FOLD_MS = 220;

/**
 * Removal animates out first and only then leaves the cart, so the books below move up
 * instead of jumping.
 */
export function useLeavingLine(remove: () => void) {
  const [leaving, setLeaving] = useState(false);
  return {
    leaving,
    fadeMs: FADE_MS,
    foldMs: FOLD_MS,
    leave: () => {
      if (leaving) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return remove();
      setLeaving(true);
      window.setTimeout(remove, FADE_MS + FOLD_MS);
    },
  };
}
