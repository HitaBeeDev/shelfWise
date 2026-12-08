"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { EASE, reducedMotion } from "@/lib/motion";

/** One item as the list shows it: still there, or fading out after a confirmed removal. */
export type Shown<T> = { item: T; leaving: boolean };

/** How long a removed item fades before the others close the gap. */
export const LEAVE_MS = 180;
/** How long the others take to glide into their new places. */
export const REFLOW_MS = 300;

/**
 * The list to show after the saved data changes: the new items in the server's order,
 * and every item that just went away kept at its old place, marked `leaving`, so it can
 * fade before the others close the gap. Items already leaving stay leaving.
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
 * ★ The settings pages' list choreography (addresses, payment methods), driven only by
 * confirmed data: `shown` keeps a removed item for LEAVE_MS (mark it `data-st-out`),
 * `arrived` names items that appeared after the first load (`data-st-in`), and every
 * remaining item of `listRef` carrying `data-id` glides from its old place to its new one
 * (FLIP, REFLOW_MS). With reduced motion the list simply changes.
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

  // A resized window moves the items without animating; remember where they now are.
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
 * The few CSS motions beside it (React dedupes the <style>): an arriving item or empty
 * state rises 8px (250ms), a leaving one fades (180ms), a small confirmation note rises
 * in (200ms), a just-sent message rises 6px (250ms), a refiltered list fades in (180ms). Behind `prefers-reduced-motion: no-preference`.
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
