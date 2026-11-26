/**
 * ★ The hero's opening, choreographed: the words rise, the tinted disc swells in behind
 * the books, the front book rises into place, the two others fan out from behind it,
 * then the details settle. About 1.3 seconds, once per visit to the page.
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
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  [data-enter] { animation: 1000ms cubic-bezier(0.22, 1, 0.36, 1) both; }
  [data-enter="headline"] { animation-name: hero-fade-up; }
  [data-enter="intro"] { animation-name: hero-fade-up; animation-delay: 120ms; }
  [data-enter="search"] { animation-name: hero-fade-up; animation-delay: 240ms; }
  [data-enter="link"] { animation-name: hero-fade-up; animation-delay: 340ms; }

  /* The books wait, hidden and paused, until their covers are decoded (data-ready). */
  [data-stage]:not([data-ready]) { visibility: hidden; }
  [data-stage]:not([data-ready]) [data-enter] { animation-play-state: paused; }
  [data-stage] [data-enter] { will-change: transform, opacity; }
  [data-enter="disc"] { animation-name: hero-disc; animation-duration: 1200ms; }
  [data-enter="front"] { animation-name: hero-front; animation-duration: 1100ms; animation-delay: 60ms; }
  [data-enter="right"] { animation-name: hero-fan-right; animation-duration: 1100ms; animation-delay: 260ms; }
  [data-enter="left"] { animation-name: hero-fan-left; animation-duration: 1100ms; animation-delay: 300ms; }
  [data-enter="details"] { animation-name: hero-fade-up; animation-duration: 800ms; animation-delay: 520ms; }
}
@keyframes hero-fade-up { from { opacity: 0; transform: translateY(14px); } }
@keyframes hero-disc { from { opacity: 0; transform: scale(0.7); } }
@keyframes hero-front { from { opacity: 0; transform: translateY(36px) scale(0.95); } }
@keyframes hero-fan-right {
  from { opacity: 0; transform: translateX(-55%) rotate(-3deg) scale(0.92); }
}
@keyframes hero-fan-left {
  from { opacity: 0; transform: translateX(55%) rotate(3deg) scale(0.92); }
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
export const ENTRANCE_MS = 1400;
