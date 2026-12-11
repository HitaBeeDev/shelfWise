"use client";

import { useEffect } from "react";

export function useScrollMasks() {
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
