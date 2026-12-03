"use client";

import { useEffect } from "react";

/**
 * ★ The home page's motion, one system:
 * - Opening (CSS, from the first paint, no waiting for React), one overlapping timeline
 *   like a magazine spread coming to life, done by ~900ms:
 *     0ms    the masthead settles (fade, 6px)
 *     40ms   "READ" rises out of its mask (600ms)
 *     120ms  "differently." rises out of its own mask (600ms)
 *     160ms  the side column settles and the search is wiped in from the left
 *     220ms  the gallery heading settles and its rule draws out from the left (400ms)
 *     280ms  each cover is unmasked upwards (380ms, 30ms apart); the panels' colour
 *            fields are there from the start, so the composition never waits
 *     400ms  the chosen book's details rise in, group by group
 *     620ms  the vermilion full stop lands (0.7 → 1, 200ms)
 *   Played once per visit: coming back to the home page from another page shows it at
 *   rest (`data-entered` on <html> survives client navigations).
 * - Scrolling (ScrollMasks below): section heading lines rise out of masks, covers are
 *   revealed upwards through a clip, the feature cover is wiped in from the side. The
 *   Bestseller Index turns like a page (~850ms): its label settles, its rule draws out,
 *   its two lines rise out of their masks, ranks rise 12px, covers are unmasked 35ms
 *   apart (data-scroll-delay places each in the sequence). Each plays once, when it first
 *   comes into view; the panels' colours are there throughout.
 * Transforms, opacity and clip-path only. Nothing waits on the opening: every control is
 * there and usable from the first paint. Without JavaScript nothing is hidden; with
 * reduced motion nothing moves. Lives with the component (not globals.css); React dedupes
 * the <style>.
 */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const ENTERED_AFTER_MS = 1100;
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  :root:not([data-entered]) [data-enter="nav"] { animation: home-settle 400ms ${EASE} backwards; }
  :root:not([data-entered]) [data-line] { animation: home-line 600ms ${EASE} 40ms backwards; }
  :root:not([data-entered]) [data-line="2"] { animation-delay: 120ms; }
  :root:not([data-entered]) [data-dot] { animation: home-dot 200ms ${EASE} 620ms backwards; }
  :root:not([data-entered]) [data-fade] { animation: home-settle 450ms ${EASE} 160ms backwards; }
  /* "backwards", not "both": once played, no clip-path stays behind to cut off the
     search's offset shadow and its suggestions, or a panel's focus ring. */
  :root:not([data-entered]) [data-reveal="search"] { animation: home-wipe 500ms ${EASE} 160ms backwards; }
  :root:not([data-entered]) [data-enter="heading"] { animation: home-settle 400ms ${EASE} 220ms backwards; }
  :root:not([data-entered]) [data-rule] { transform-origin: left; animation: home-rule 400ms ${EASE} 220ms backwards; }
  :root:not([data-entered]) [data-panel="edit"] [data-art] {
    animation: home-art 380ms ${EASE} backwards;
    animation-delay: calc(280ms + var(--i, 0) * 30ms);
  }
  :root:not([data-entered]) [data-panel="edit"][data-open] [data-item] {
    animation-delay: calc(400ms + var(--k, 0) * 25ms);
  }

  [data-scroll-ready] [data-scroll] { transition: clip-path 900ms ${EASE}, translate 900ms ${EASE}; }
  [data-scroll-ready] [data-scroll="line"] > * { transition: translate 850ms ${EASE}; }
  [data-scroll-ready] [data-scroll="line"]:not([data-shown]) > * { translate: 0 105%; }
  [data-scroll-ready] [data-scroll="clip"]:not([data-shown]) { clip-path: inset(100% 0 0 0); }
  [data-scroll-ready] [data-scroll="wipe"]:not([data-shown]) { clip-path: inset(0 100% 0 0); translate: -24px 0; }

  /* The Bestseller Index's page-turn: label, rule, two masked lines, ranks, covers. */
  [data-scroll-ready] [data-scroll="fade"] { transition: opacity 220ms ${EASE}, translate 220ms ${EASE}; }
  [data-scroll-ready] [data-scroll="fade"]:not([data-shown]) { opacity: 0; translate: 0 6px; }
  [data-scroll-ready] [data-scroll="rule"] { transform-origin: left; transition: scale 400ms ${EASE}; }
  [data-scroll-ready] [data-scroll="rule"]:not([data-shown]) { scale: 0 1; }
  [data-scroll-ready] [data-scroll="mask"] > * { transition: translate 550ms ${EASE}; transition-delay: inherit; }
  [data-scroll-ready] [data-scroll="mask"]:nth-of-type(2) > * { transition-duration: 600ms; }
  [data-scroll-ready] [data-scroll="mask"]:not([data-shown]) > * { translate: 0 100%; }
  [data-scroll-ready] [data-scroll="rise"] { transition: opacity 250ms ${EASE}, translate 250ms ${EASE}; }
  [data-scroll-ready] [data-scroll="rise"]:not([data-shown]) { opacity: 0; translate: 0 12px; }
  [data-scroll-ready] [data-scroll="art"] { transition: clip-path 400ms ${EASE}; }
  [data-scroll-ready] [data-scroll="art"]:not([data-shown]) { clip-path: inset(100% 0 0 0); }

  /* The book club's spread: its cover rises 18px out of a mask (650ms), the outlined
     number behind it simply comes up (400ms). */
  [data-scroll-ready] [data-scroll="lift"] { transition: clip-path 650ms ${EASE}, translate 650ms ${EASE}; }
  [data-scroll-ready] [data-scroll="lift"]:not([data-shown]) { clip-path: inset(100% 0 0 0); translate: 0 18px; }
  [data-scroll-ready] [data-scroll="glow"] { transition: opacity 400ms ${EASE}; }
  [data-scroll-ready] [data-scroll="glow"]:not([data-shown]) { opacity: 0; }
  /* Read by mood: its rows slide 6px in from the left, 30ms apart. */
  [data-scroll-ready] [data-scroll="slide"] { transition: opacity 250ms ${EASE}, translate 250ms ${EASE}; }
  [data-scroll-ready] [data-scroll="slide"]:not([data-shown]) { opacity: 0; translate: -6px 0; }
  /* The footer's signature: "shelf" rises out of its mask (650ms), "wise" 80ms later
     (700ms), then the vermilion square is set down (0.65 → 1, 220ms). */
  [data-scroll-ready] [data-scroll="sign"] > * { transition: translate 650ms ${EASE}; transition-delay: inherit; }
  [data-scroll-ready] [data-scroll="sign"] + [data-scroll="sign"] > * { transition-duration: 700ms; }
  [data-scroll-ready] [data-scroll="sign"]:not([data-shown]) > * { translate: 0 115%; }
  [data-scroll-ready] [data-scroll="stamp"] { transition: opacity 220ms ${EASE}, scale 220ms ${EASE}; }
  [data-scroll-ready] [data-scroll="stamp"]:not([data-shown]) { opacity: 0; scale: 0.65; }
}
@keyframes home-line { from { transform: translateY(105%); } }
@keyframes home-settle { from { opacity: 0; transform: translateY(-6px); } }
@keyframes home-dot { from { opacity: 0; transform: scale(0.7); } }
@keyframes home-rule { from { transform: scaleX(0); } }
@keyframes home-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes home-art { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
`;

/** After the opening has played once, keeps it from replaying on client navigations. */
function useEnteredOnce() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.entered !== undefined) return;
    const timer = window.setTimeout(() => {
      root.dataset.entered = "";
    }, ENTERED_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
}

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
          // An element can name its own place in a sequence (data-scroll-delay, ms).
          const own = el.dataset.scrollDelay;
          el.style.transitionDelay = own ? `${own}ms` : `${Math.min(order++, 5) * 80}ms`;
          el.dataset.shown = "";
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    // Sections stream in as server HTML before React hydrates them; marking them then
    // (data-shown, a transition delay) would make the HTML differ from what React expects
    // and fail hydration. So an element is only touched once React owns it, and the
    // ones still waiting are looked at again shortly.
    const hydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
    const inSwipeRow = (el: Element) => {
      for (let a = el.parentElement; a; a = a.parentElement) {
        const overflow = getComputedStyle(a).overflowX;
        if ((overflow === "auto" || overflow === "scroll") && a.scrollWidth > a.clientWidth)
          return true;
      }
      return false;
    };
    let retry = 0;
    const observe = () => {
      let waiting = false;
      for (const el of document.querySelectorAll("[data-scroll]")) {
        if (seen.has(el)) continue;
        if (!hydrated(el)) {
          waiting = true;
          continue;
        }
        seen.add(el);
        // Already above the fold or scrolled past, or inside a sideways swipe row
        // (where it can't be seen scrolling in): show at once, no animation.
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92 || inSwipeRow(el)) {
          (el as HTMLElement).dataset.shown = "";
        } else io.observe(el);
      }
      if (waiting && !retry) {
        retry = window.setTimeout(() => {
          retry = 0;
          observe();
        }, 150);
      }
    };
    observe();
    root.dataset.scrollReady = "";
    // Sections stream in after the first paint: pick them up as they arrive.
    const mutations = new MutationObserver(observe);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(retry);
      io.disconnect();
      mutations.disconnect();
      delete root.dataset.scrollReady;
    };
  }, []);
}

export function HomeMotion() {
  useEnteredOnce();
  useScrollMasks();
  return (
    <style href="home-motion" precedence="default">
      {CSS}
    </style>
  );
}
