import type { KeyboardEvent } from "react";

import { WIDE } from "./BookGallery.constants";

/** ←/→ (and Home/End) move between the panels' covers; focus opens the panel. */
export function focusCoverByKey(e: KeyboardEvent<HTMLUListElement>, active: number, count: number) {
  const keys: Record<string, number> = {
    ArrowRight: active + 1,
    ArrowLeft: active - 1,
    Home: 0,
    End: count - 1,
  };
  if (!(e.key in keys) || (e.target as HTMLElement).closest("button")) return;
  const next = Math.max(0, Math.min(count - 1, keys[e.key]!));
  e.preventDefault();
  e.currentTarget
    .querySelectorAll<HTMLElement>("[data-cover]")
    [next]?.focus({ preventScroll: window.matchMedia(WIDE).matches });
}
