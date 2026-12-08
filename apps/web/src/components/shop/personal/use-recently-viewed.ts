"use client";

import { useMemo, useSyncExternalStore } from "react";

import {
  readRecentlyViewed,
  recentlyViewedSnapshot,
  subscribeRecentlyViewed,
} from "@/lib/recently-viewed";

/**
 * Live across tabs. `null` while hydrating, since the server can't know.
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
