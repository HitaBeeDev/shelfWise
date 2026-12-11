"use client";

import { REDUCED } from "./use-motion-preferences.constants";

export function subscribeReduced(listener: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
