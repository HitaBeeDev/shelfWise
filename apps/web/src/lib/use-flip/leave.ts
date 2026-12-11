"use client";

import { EASE, reducedMotion } from "../motion";
import { FLIP_MS } from "./use-flip.constants";

/**
 * Stays hidden until the data takes it out; `restore` brings it back if the change was
 * refused.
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
