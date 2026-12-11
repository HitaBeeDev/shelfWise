"use client";

import { useSyncExternalStore } from "react";

import { subscribeVisibility } from "./subscribe-visibility";

/** False while the tab is in the background: autoplaying things should wait. */
export function usePageVisible(): boolean {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "visible",
    () => false,
  );
}
