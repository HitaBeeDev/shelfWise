"use client";

import { useEffect, useRef, useState } from "react";

import type { countByStatus } from "@/lib/bookshelf/count-by-status";
import { reducedMotion } from "@/lib/motion";

import type { JournalView } from "../journal/journal.types";

const OUT_MS = 110;

/**
 * Opens on what's in progress, else the to-read pile, else everything, chosen once:
 * emptying a shelf (its last book moved on) never switches the reader away from it.
 */
export function useJournalView(counts: ReturnType<typeof countByStatus>, hasEntries: boolean) {
  const [picked, setPicked] = useState<JournalView | null>(null);
  const [outgoing, setOutgoing] = useState<JournalView | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const view: JournalView =
    picked ?? (counts.READING > 0 ? "READING" : counts.WANT_TO_READ > 0 ? "WANT_TO_READ" : "ALL");
  if (picked === null && hasEntries) setPicked(view);

  const select = (next: JournalView) => {
    if (next === view) return;
    clearTimeout(timer.current);
    setPicked(next);
    if (reducedMotion()) return setOutgoing(null);
    setOutgoing((was) => was ?? view);
    timer.current = setTimeout(() => setOutgoing(null), OUT_MS);
  };

  return { view, shownView: outgoing ?? view, leaving: outgoing !== null, select };
}
