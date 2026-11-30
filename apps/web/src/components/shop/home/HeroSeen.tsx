"use client";

import { useEffect } from "react";

import { ENTRANCE_MS, HERO_SEEN_KEY, READY_TIMEOUT_MS } from "./HeroEntrance";

/** Past the latest the opening can still be moving: the stage's longest wait, then the entrance. */
const DONE_MS = READY_TIMEOUT_MS + ENTRANCE_MS + 100;

/**
 * Remembers that the hero's opening has played (HeroEntrance), whether or not the book
 * stage loaded: in sessionStorage for reloads and later visits in this session, and on
 * <html> so coming back with a client-side link doesn't replay it either. Renders nothing.
 */
export function HeroSeen() {
  useEffect(() => {
    if (document.documentElement.hasAttribute("data-hero-seen")) return;
    const timer = setTimeout(() => {
      document.documentElement.dataset.heroSeen = "";
      try {
        sessionStorage.setItem(HERO_SEEN_KEY, "1");
      } catch {
        // Storage blocked (private mode): the opening simply plays again next time.
      }
    }, DONE_MS);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
