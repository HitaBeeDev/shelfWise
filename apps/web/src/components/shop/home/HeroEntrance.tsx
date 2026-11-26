/**
 * ★ The hero's opening, choreographed: the words rise, the tinted disc swells in behind
 * the books, the front book rises into place, the two others fan out from behind it,
 * then the details settle. About 1.3 seconds, once per visit to the page.
 *
 * CSS keyframes rather than transitions or JavaScript, so it plays from the very first
 * paint of the server HTML: no flash of the finished layout before hydration, nothing
 * for the main thread to do. Elements opt in with `data-enter="…"`.
 * Without JavaScript (`scripting: none`) or with reduced motion, nothing animates.
 * The front book never starts transparent, so the largest image is never held back.
 * The words sit outside the streamed part of the hero, so they play exactly once.
 *
 * Lives with the component (not globals.css); React hoists and dedupes the <style>.
 */
const CSS = `
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  [data-enter] { animation: 900ms cubic-bezier(0.16, 1, 0.3, 1) both; }
  [data-enter="headline"] { animation-name: hero-fade-up; animation-duration: 1000ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  [data-enter="intro"] { animation-name: hero-fade-up; animation-duration: 1000ms; animation-delay: 120ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  [data-enter="search"] { animation-name: hero-fade-up; animation-duration: 1000ms; animation-delay: 240ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  [data-enter="link"] { animation-name: hero-fade-up; animation-duration: 1000ms; animation-delay: 340ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  [data-enter="disc"] { animation-name: hero-disc; animation-duration: 1100ms; animation-delay: 60ms; }
  [data-enter="front"] { animation-name: hero-front; animation-duration: 1000ms; animation-delay: 140ms; }
  [data-enter="right"] { animation-name: hero-fan-right; animation-duration: 1000ms; animation-delay: 420ms; }
  [data-enter="left"] { animation-name: hero-fan-left; animation-duration: 1000ms; animation-delay: 480ms; }
  [data-enter="details"] { animation-name: hero-fade-up; animation-duration: 600ms; animation-delay: 780ms; }
}
@keyframes hero-fade-up { from { opacity: 0; transform: translateY(14px); } }
@keyframes hero-disc { from { opacity: 0; transform: scale(0.55); } }
@keyframes hero-front { from { transform: translateY(64px) scale(0.92); } }
@keyframes hero-fan-right {
  from { opacity: 0; transform: translateX(-70%) translateY(6%) rotate(-4deg) scale(0.88); }
}
@keyframes hero-fan-left {
  from { opacity: 0; transform: translateX(70%) translateY(6%) rotate(4deg) scale(0.88); }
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
export const ENTRANCE_MS = 1500;
