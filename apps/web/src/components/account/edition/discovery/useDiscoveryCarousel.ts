"use client";

import { useEffect, useRef, useState } from "react";

import { LEAVE_MS } from "./discovery.constants";
import type { CoverState } from "./discovery.types";

export type Direction = "next" | "prev";

export function useDiscoveryCarousel(total: number) {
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
    if (total < 2) return;
    const next = (n + total) % total;
    if (next === index) return;
    if (timer.current) window.clearTimeout(timer.current);
    setDir(direction);
    setLeaving(index);
    setIndex(next);
    setTurned(true);
    timer.current = window.setTimeout(() => setLeaving(null), LEAVE_MS);
  };
  const stateOf = (i: number): CoverState =>
    i === index ? (turned ? "in" : "on") : i === leaving ? "out" : "off";

  return { index, dir, turned, total, go, stateOf };
}

export type DiscoveryCarouselState = ReturnType<typeof useDiscoveryCarousel>;
