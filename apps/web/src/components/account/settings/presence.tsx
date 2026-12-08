"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { EASE, reducedMotion } from "@/lib/motion";

export type Shown<T> = { item: T; leaving: boolean };

export const LEAVE_MS = 180;
export const REFLOW_MS = 300;

/**
 * Removed items stay at their old place, marked `leaving`, so they can fade before the
 * others close the gap.
 */
export function mergePresence<T extends { id: string }>(
  previous: readonly Shown<T>[],
  next: readonly T[],
): Shown<T>[] {
  const ids = new Set(next.map((item) => item.id));
  const result: Shown<T>[] = next.map((item) => ({ item, leaving: false }));
  previous.forEach((shown, index) => {
    if (!ids.has(shown.item.id)) {
      result.splice(Math.min(index, result.length), 0, { item: shown.item, leaving: true });
    }
  });
  return result;
}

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
      const before = new Set(shown.map((s) => s.item.id));
      setArrived(new Set(data.filter((a) => !before.has(a.id)).map((a) => a.id)));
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

  const listRef = useRef<HTMLUListElement>(null);
  const places = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const next = new Map<string, { x: number; y: number }>();
    for (const el of listRef.current?.querySelectorAll<HTMLElement>(":scope > [data-id]") ?? []) {
      const id = el.dataset.id ?? "";
      const at = { x: el.offsetLeft, y: el.offsetTop };
      const was = places.current.get(id);
      if (was && (was.x !== at.x || was.y !== at.y) && !reducedMotion()) {
        el.animate([{ translate: `${was.x - at.x}px ${was.y - at.y}px` }, { translate: "0 0" }], {
          duration: REFLOW_MS,
          easing: EASE,
        });
      }
      next.set(id, at);
    }
    places.current = next;
  }, [shown]);

  const hasItems = shown.length > 0;
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => {
      for (const el of list.querySelectorAll<HTMLElement>(":scope > [data-id]")) {
        places.current.set(el.dataset.id ?? "", { x: el.offsetLeft, y: el.offsetTop });
      }
    });
    ro.observe(list);
    return () => ro.disconnect();
  }, [hasItems]);

  return { shown, arrived, listRef };
}

/**
 * React dedupes the <style>. Behind `prefers-reduced-motion: no-preference`.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-st-in] { animation: st-in 250ms ${EASE} backwards; }
  [data-st-out] { animation: st-out ${LEAVE_MS}ms ${EASE} forwards; }
  [data-st-note] { animation: st-in 200ms ${EASE} backwards; }
  [data-st-new] { animation: st-new 250ms ${EASE} backwards; }
  [data-st-fade] { animation: st-fade 180ms ${EASE} backwards; }
}
@keyframes st-in { from { opacity: 0; translate: 0 8px; } }
@keyframes st-out { to { opacity: 0; } }
@keyframes st-new { from { opacity: 0; translate: 0 6px; } }
@keyframes st-fade { from { opacity: 0; } }
`;

export function SettingsMotion() {
  return (
    <style href="account-settings" precedence="default">
      {CSS}
    </style>
  );
}
