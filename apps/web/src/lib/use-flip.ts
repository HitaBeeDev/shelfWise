"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

import { EASE, reducedMotion } from "./motion";

/** Timings (ms) of a collection's own motion. */
export const FLIP_MS = { leave: 170, arrive: 280, reflow: 400 } as const;

/**
 * ★ FLIP for a collection whose items carry `data-flip="<stable id>"` inside `ref` (the
 * wishlist's books, the bookshelf's). After each change of `order` or `setting`, every
 * item that moved is played from where it was to where it is (translate, 400ms); when
 * the setting itself changed (a new composition), each item's new form also fades up over
 * the same glide. An item that wasn't there rises 8px in (280ms).
 *
 * Places are kept relative to the container (offsets, so it must be positioned) and
 * refreshed when it resizes, so scrolling and resizing never count as movement.
 * `element` names the container element: give a new value when it is replaced. Nothing
 * moves with reduced motion.
 */
export function useFlip(
  ref: RefObject<HTMLElement | null>,
  order: string,
  setting: string,
  element: string = "",
) {
  const places = useRef(new Map<string, { x: number; y: number }>());
  const lastSetting = useRef(setting);

  const read = () => {
    const next = new Map<string, { x: number; y: number; el: HTMLElement }>();
    for (const el of ref.current?.querySelectorAll<HTMLElement>("[data-flip]") ?? []) {
      next.set(el.dataset.flip!, { x: el.offsetLeft, y: el.offsetTop, el });
    }
    return next;
  };
  const remember = (now: ReturnType<typeof read>) => {
    places.current = new Map([...now].map(([k, { x, y }]) => [k, { x, y }]));
  };

  useLayoutEffect(() => {
    const before = places.current;
    const recomposed = lastSetting.current !== setting;
    lastSetting.current = setting;
    const now = read();
    if (before.size > 0 && !reducedMotion()) {
      for (const [key, { x, y, el }] of now) {
        const was = before.get(key);
        if (!was) {
          el.animate(
            [
              { opacity: 0, translate: "0 8px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: FLIP_MS.arrive, easing: EASE, fill: "backwards" },
          );
          continue;
        }
        const moved = was.x !== x || was.y !== y;
        if (!moved && !recomposed) continue;
        el.animate(
          [
            {
              translate: `${was.x - x}px ${was.y - y}px`,
              ...(recomposed ? { opacity: 0.35 } : {}),
            },
            { translate: "0 0", ...(recomposed ? { opacity: 1 } : {}) },
          ],
          { duration: FLIP_MS.reflow, easing: EASE },
        );
      }
    }
    remember(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when order or setting change
  }, [order, setting]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => remember(read()));
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new container per `element`
  }, [element]);
}

/**
 * An item leaving its collection: it fades and shrinks to 97% (170ms) and stays hidden
 * until the data takes it out. `restore` brings it back (the change was refused).
 * Instant with reduced motion or without the element.
 */
export function leave(el: HTMLElement | null | undefined): {
  done: Promise<void>;
  restore: () => void;
} {
  if (!el || reducedMotion()) return { done: Promise.resolve(), restore: () => {} };
  el.style.pointerEvents = "none";
  const animation = el.animate(
    [
      { opacity: 1, scale: 1 },
      { opacity: 0, scale: 0.97 },
    ],
    { duration: FLIP_MS.leave, easing: EASE, fill: "forwards" },
  );
  return {
    done: animation.finished.then(
      () => undefined,
      () => undefined,
    ),
    restore: () => {
      animation.cancel();
      el.style.pointerEvents = "";
    },
  };
}
