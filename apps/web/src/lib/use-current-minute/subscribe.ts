"use client";

/**
 * The current minute (ms since epoch, rounded down), for dates worked out in the browser:
 * cached pages can't bake "now" in at render time. One shared 30-second timer however
 * many components ask (a results page has 24 cards). `null` on the server and during
 * hydration, so the first client render matches the server's.
 */
export const listeners = new Set<() => void>();

export let timer: ReturnType<typeof setInterval> | null = null;

export function subscribe(onChange: () => void) {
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
