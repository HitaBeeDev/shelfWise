"use client";

import { useSyncExternalStore } from "react";

/**
 * The current minute (ms since epoch, rounded down), for dates worked out in the browser:
 * cached pages can't bake "now" in at render time. One shared 30-second timer however
 * many components ask (a results page has 24 cards). `null` on the server and during
 * hydration, so the first client render matches the server's.
 */
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  timer ??= setInterval(() => {
    for (const listener of listeners) listener();
  }, 30_000);
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const currentMinute = () => Math.floor(Date.now() / 60_000) * 60_000;
const noMinute = () => null;

export function useCurrentMinute(): number | null {
  return useSyncExternalStore(subscribe, currentMinute, noMinute);
}
