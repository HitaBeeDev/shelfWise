/**
 * ★ The hero's opening, choreographed: the words rise (the headline without fading in),
 * the tinted disc swells in behind the books, the front book rises into place, the two
 * others fan out from behind it, then the details settle. About half a second, so it introduces the page without
 * holding it up; once per browser session, after which the hero is simply there
 * (see HERO_SEEN_KEY).
 *
 * CSS keyframes rather than transitions or JavaScript, so it plays from the very first
 * paint of the server HTML: no flash of the finished layout before hydration, nothing
 * for the main thread to do. Elements opt in with `data-enter="…"`.
 * Without JavaScript (`scripting: none`) or with reduced motion, nothing animates.
 * The books wait until their covers are decoded, so nothing pops in mid-move.
 * The words sit outside the streamed part of the hero, so they play exactly once.
 *
 * Lives with the component (not globals.css); React hoists and dedupes the <style>.
 */
const CSS = `
/* Skipped once it has played this session (data-hero-seen on <html>). */
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  :root:not([data-hero-seen]) [data-enter] { animation: 420ms cubic-bezier(0.22, 1, 0.36, 1) both; }
  :root:not([data-hero-seen]) [data-enter="headline"] { animation-name: hero-rise; }
  :root:not([data-hero-seen]) [data-enter="intro"] { animation-name: hero-fade-up; animation-delay: 40ms; }
  :root:not([data-hero-seen]) [data-enter="search"] { animation-name: hero-fade-up; animation-delay: 80ms; }
  :root:not([data-hero-seen]) [data-enter="link"] { animation-name: hero-fade-up; animation-delay: 110ms; }

  /* The books wait, hidden and paused, until their covers are decoded (data-ready). */
  :root:not([data-hero-seen]) [data-stage]:not([data-ready]) { visibility: hidden; }
  :root:not([data-hero-seen]) [data-stage]:not([data-ready]) [data-enter] { animation-play-state: paused; }
  :root:not([data-hero-seen]) [data-stage] [data-enter] { will-change: transform, opacity; }
  :root:not([data-hero-seen]) [data-enter="disc"] { animation-name: hero-disc; animation-duration: 480ms; }
  :root:not([data-hero-seen]) [data-enter="front"] { animation-name: hero-front; animation-duration: 440ms; }
  :root:not([data-hero-seen]) [data-enter="right"] { animation-name: hero-fan-right; animation-duration: 440ms; animation-delay: 60ms; }
  :root:not([data-hero-seen]) [data-enter="left"] { animation-name: hero-fan-left; animation-duration: 440ms; animation-delay: 80ms; }
  :root:not([data-hero-seen]) [data-enter="details"] { animation-name: hero-fade-up; animation-duration: 320ms; animation-delay: 180ms; }
}
/* The headline is likely the page's LCP element: it moves but is visible from the first paint. */
@keyframes hero-rise { from { transform: translateY(10px); } }
@keyframes hero-fade-up { from { opacity: 0; transform: translateY(10px); } }
@keyframes hero-disc { from { opacity: 0; transform: scale(0.8); } }
@keyframes hero-front { from { opacity: 0; transform: translateY(24px) scale(0.96); } }
@keyframes hero-fan-right {
  from { opacity: 0; transform: translateX(-45%) rotate(-3deg) scale(0.92); }
}
@keyframes hero-fan-left {
  from { opacity: 0; transform: translateX(45%) rotate(3deg) scale(0.92); }
}
`;

/** Render once in the hero. */
export function HeroEntranceStyles() {
  return (
    <style href="shelfwise-hero-entrance" precedence="default">
      {CSS}
    </style>
  );
}

/** How long the whole opening takes; after it, the stage drops its entrance attributes. */
export const ENTRANCE_MS = 600;

/** The longest the stage waits for cover images before playing anyway (HeroStage). */
export const READY_TIMEOUT_MS = 1200;

/**
 * Set in sessionStorage once the opening has played: later visits in the same session
 * (reloads, coming back to the home page) show the hero as it is, without the entrance.
 * A new tab or browser session plays it again.
 */
export const HERO_SEEN_KEY = "shelfwise:hero-seen";

/**
 * Runs in <head> before the first paint (app/root-document.tsx): the entrance is pure
 * CSS from the server HTML, so the "already seen" flag must be on <html> before anything
 * renders, or the hero would start animating and then jump.
 */
export const heroSeenInitScript = `(function(){try{if(sessionStorage.getItem(${JSON.stringify(
  HERO_SEEN_KEY,
)}))document.documentElement.dataset.heroSeen="";}catch(e){}})();`;
