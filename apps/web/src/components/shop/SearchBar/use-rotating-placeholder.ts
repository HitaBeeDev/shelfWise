"use client";

import { useEffect, useState } from "react";

import { usePageVisible } from "@/lib/use-motion-preferences/use-page-visible";
import { usePrefersReducedMotion } from "@/lib/use-motion-preferences/use-prefers-reduced-motion";

import { PLACEHOLDER_MS } from "./SearchBar.constants";

/** Rotates only while the box is idle: not in use, tab visible, no reduced motion. */
export function useRotatingPlaceholder(placeholders: readonly string[], inUse: boolean) {
  const [index, setIndex] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const pageVisible = usePageVisible();
  const idle = placeholders.length > 1 && !reducedMotion && pageVisible && !inUse;
  useEffect(() => {
    if (!idle) return;
    const timer = setInterval(() => setIndex((i) => i + 1), PLACEHOLDER_MS);
    return () => clearInterval(timer);
  }, [idle]);
  return index;
}
