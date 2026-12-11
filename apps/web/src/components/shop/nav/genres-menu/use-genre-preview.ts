"use client";

import { useEffect, useRef, useState } from "react";

import type { State } from "@/components/shop/home/stacked-pager/stacked-pager.types";

/** Hover intent, so a pass across the list doesn't flicker. */
const INTENT_MS = 120;
const LEAVE_MS = 140;

export function useGenrePreview(first: string) {
  const [current, setCurrent] = useState(first);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [turned, setTurned] = useState(false);
  const intent = useRef<number | null>(null);
  const leave = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (intent.current) window.clearTimeout(intent.current);
      if (leave.current) window.clearTimeout(leave.current);
    },
    [],
  );

  const show = (slug: string) => {
    if (intent.current) window.clearTimeout(intent.current);
    intent.current = null;
    if (slug === current) return;
    if (leave.current) window.clearTimeout(leave.current);
    setLeaving(current);
    setCurrent(slug);
    setTurned(true);
    leave.current = window.setTimeout(() => setLeaving(null), LEAVE_MS);
  };

  return {
    show,
    intend: (slug: string) => {
      if (intent.current) window.clearTimeout(intent.current);
      intent.current = window.setTimeout(() => show(slug), INTENT_MS);
    },
    cancelIntent: () => {
      if (intent.current) window.clearTimeout(intent.current);
    },
    stateOf: (slug: string): State =>
      slug === current ? (turned ? "in" : "on") : slug === leaving ? "out" : "off",
  };
}
