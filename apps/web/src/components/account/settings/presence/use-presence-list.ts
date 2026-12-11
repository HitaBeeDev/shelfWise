"use client";

import { useEffect, useState } from "react";

import { reducedMotion } from "@/lib/motion";

import { arrivedIds } from "./arrived-ids";
import { mergePresence } from "./merge-presence";
import { LEAVE_MS } from "./presence.constants";
import type { Shown } from "./shown.types";
import { useFlipGlide } from "./use-flip-glide";

/**
 * Driven only by confirmed data. Mark leaving items `data-st-out`, arrived ones
 * `data-st-in`; items in `listRef` need `data-id` to glide (FLIP).
 */
export function usePresenceList<T extends { id: string }>(data: T[] | undefined) {
  const [source, setSource] = useState<T[] | null>(null);
  const [shown, setShown] = useState<Shown<T>[]>([]);
  const [arrived, setArrived] = useState<ReadonlySet<string>>(new Set());
  if (data && data !== source) {
    setSource(data);
    if (source === null) {
      setShown(data.map((item) => ({ item, leaving: false })));
    } else {
      setArrived(arrivedIds(shown, data));
      setShown(mergePresence(shown, data));
    }
  }

  useEffect(() => {
    if (!shown.some((s) => s.leaving)) return;
    const timer = setTimeout(
      () => setShown((list) => list.filter((s) => !s.leaving)),
      reducedMotion() ? 0 : LEAVE_MS,
    );
    return () => clearTimeout(timer);
  }, [shown]);

  const listRef = useFlipGlide(shown);

  return { shown, arrived, listRef };
}
