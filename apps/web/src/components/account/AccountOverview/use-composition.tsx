"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Stage } from "./AccountOverview.types";

/**
 * A later stage change recomposes through a view transition, so the sections glide
 * instead of jumping.
 */
export function useComposition(target: Stage | null): Stage {
  const [shown, setShown] = useState<Stage>(target ?? "returning");
  const settled = useRef(target !== null);
  useEffect(() => {
    if (target === null || target === shown) {
      if (target !== null) settled.current = true;
      return;
    }
    const first = !settled.current;
    settled.current = true;
    const calm =
      first ||
      typeof document.startViewTransition !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) setShown(target);
    else document.startViewTransition(() => flushSync(() => setShown(target)));
  }, [target, shown]);
  return shown;
}
