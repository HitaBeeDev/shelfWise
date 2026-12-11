"use client";

import type { WishlistList } from "@shelfwise/shared";
import { useEffect, useRef, useState } from "react";

import { reducedMotion } from "../../../../lib/motion";

const OUT_MS = 120;

/** The chosen list, and the one still fading out while it's swapped. */
export function useListSelection(lists: WishlistList[]) {
  const [selected, setSelected] = useState<string | null>(null);
  const [outgoing, setOutgoing] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const current = lists.find((l) => l.id === selected) ?? lists[0] ?? null;
  const shown = (outgoing && lists.find((l) => l.id === outgoing)) || current;

  const select = (listId: string) => {
    if (listId === current?.id) return;
    setSelected(listId);
    clearTimeout(timer.current);
    if (!current || reducedMotion()) {
      setOutgoing(null);
      return;
    }
    setOutgoing((was) => was ?? current.id);
    timer.current = setTimeout(() => setOutgoing(null), OUT_MS);
  };

  return { current, shown, leaving: outgoing !== null, select };
}
