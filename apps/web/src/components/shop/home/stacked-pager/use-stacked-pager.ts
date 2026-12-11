"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import type { Direction, State } from "./stacked-pager.types";

/** Nothing rotates by itself; the leaving pick stays "out" just long enough to exit. */
export function useStackedPager(total: number, leaveMs: number) {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [dir, setDir] = useState<Direction>("next");
  const [turned, setTurned] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const go = (n: number, direction: Direction) => {
    const next = (n + total) % total;
    if (next === index) return;
    if (timer.current) window.clearTimeout(timer.current);
    setDir(direction);
    setLeaving(index);
    setIndex(next);
    setTurned(true);
    timer.current = window.setTimeout(() => setLeaving(null), leaveMs);
  };

  return {
    index,
    leaving,
    dir,
    turned,
    go,
    stateOf: (i: number): State =>
      i === index ? (turned ? "in" : "on") : i === leaving ? "out" : "off",
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1, "next");
      else if (e.key === "ArrowLeft") go(index - 1, "prev");
      else return;
      e.preventDefault();
    },
  };
}
