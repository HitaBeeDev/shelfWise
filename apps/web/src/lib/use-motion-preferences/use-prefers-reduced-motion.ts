"use client";

import { useSyncExternalStore } from "react";

import { subscribeReduced } from "./subscribe-reduced";
import { REDUCED } from "./use-motion-preferences.constants";

/**
 * True when the reader asked for less motion. The server and the first client render
 * assume reduced motion, so nothing animates before we know.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => true,
  );
}
