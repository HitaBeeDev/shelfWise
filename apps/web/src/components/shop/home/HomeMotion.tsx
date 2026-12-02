"use client";

import { useEffect } from "react";

/**
 * ★ The home page's motion, one system:
 * - Opening (CSS, from the first paint, no waiting for React): the statement's lines rise
 *   out of their masks, the side column settles, the search is wiped in from the left,
 *   then the gallery's panels are revealed top-down through a clip, one after another,
 *   and the chosen panel's details rise in. Under a second in all.
 * - Scrolling (ScrollMasks below): section heading lines rise out of masks, covers are
 *   revealed upwards through a clip, the feature cover is wiped in from the side. Each
 *   plays once, when it first comes into view.
 * Transforms and clip-path only. Without JavaScript nothing is hidden; with reduced motion
 * nothing moves. Lives with the component (not globals.css); React dedupes the <style>.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-line] { animation: home-line 850ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  [data-line="2"] { animation-delay: 90ms; }
  [data-fade] { animation: home-fade 500ms cubic-bezier(0.16, 1, 0.3, 1) 220ms both; }
  /* "backwards", not "both": once played, no clip-path stays behind to cut off the
     search's offset shadow and its suggestions, or a panel's focus ring. */
  [data-reveal="search"] { animation: home-wipe 650ms cubic-bezier(0.2, 0.8, 0.2, 1) 280ms backwards; }
  /* The seal stamps in after the headline: turned back a little, settling into place. */
  [data-emblem] { animation: home-seal 900ms cubic-bezier(0.22, 1, 0.36, 1) 420ms backwards; }
  [data-panel] {
    animation: home-panel 800ms cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
    animation-delay: calc(360ms + var(--i, 0) * 60ms);
  }

  [data-scroll-ready] [data-scroll] { transition: clip-path 900ms cubic-bezier(0.2, 0.8, 0.2, 1), translate 900ms cubic-bezier(0.2, 0.8, 0.2, 1); }
  [data-scroll-ready] [data-scroll="line"] > * { transition: translate 850ms cubic-bezier(0.2, 0.8, 0.2, 1); }
  [data-scroll-ready] [data-scroll="line"]:not([data-shown]) > * { translate: 0 105%; }
  [data-scroll-ready] [data-scroll="clip"]:not([data-shown]) { clip-path: inset(100% 0 0 0); }
  [data-scroll-ready] [data-scroll="wipe"]:not([data-shown]) { clip-path: inset(0 100% 0 0); translate: -24px 0; }
}
@keyframes home-line { from { transform: translateY(105%); } }
@keyframes home-fade { from { opacity: 0; transform: translateY(8px); } }
@keyframes home-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes home-seal { from { opacity: 0; transform: scale(0.82) rotate(-35deg); } }
@keyframes home-panel { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
`;

/** Marks each [data-scroll] element shown once it comes into view (with a little stagger). */
function useScrollMasks() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          io.unobserve(el);
          el.style.transitionDelay = `${Math.min(order++, 5) * 80}ms`;
          el.dataset.shown = "";
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const observe = () => {
      for (const el of document.querySelectorAll("[data-scroll]")) {
        if (seen.has(el)) continue;
        seen.add(el);
        // Already above the fold or scrolled past: show at once, no animation.
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
          (el as HTMLElement).dataset.shown = "";
        } else io.observe(el);
      }
    };
    observe();
    root.dataset.scrollReady = "";
    // Sections stream in after the first paint: pick them up as they arrive.
    const mutations = new MutationObserver(observe);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mutations.disconnect();
      delete root.dataset.scrollReady;
    };
  }, []);
}

export function HomeMotion() {
  useScrollMasks();
  return (
    <style href="home-motion" precedence="default">
      {CSS}
    </style>
  );
}
