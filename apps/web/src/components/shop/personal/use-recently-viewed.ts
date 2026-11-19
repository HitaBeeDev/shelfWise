"use client";

import { useMemo, useSyncExternalStore } from "react";

import {
  readRecentlyViewed,
  recentlyViewedSnapshot,
  subscribeRecentlyViewed,
} from "@/lib/recently-viewed";

/**
 * The "Remember books I look at" switch and the remembered ids, live across tabs.
 * `null` while hydrating (the server can't know), so nothing renders twice.
 */
export function useRecentlyViewed(): { remembering: boolean; viewed: string[] } | null {
  const snapshot = useSyncExternalStore(subscribeRecentlyViewed, recentlyViewedSnapshot, () => "");
  // Parsed from the snapshot string, so the list (and query keys) only change with it.
  return useMemo(
    () =>
      snapshot === ""
        ? null
        : {
            remembering: snapshot !== "off",
            viewed: snapshot === "off" ? [] : readRecentlyViewed(),
          },
    [snapshot],
  );
}
