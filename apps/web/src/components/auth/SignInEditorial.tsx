import type { CSSProperties } from "react";

import { T } from "@/i18n/client";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const IVORY = "#f3f0e7";
const LIME = "#dce780";

/**
 * The sign-in page's entrance, about 850ms with the phases overlapping, and only with
 * motion allowed. The midnight panel wipes open from the left (450ms); the headline's two
 * lines rise out of their masks 60ms apart (500ms, from 120ms); the line under them fades
 * in. The open book draws itself: the spine first, upwards (220ms, from 160ms), then the
 * page contours outwards from it, each pair 22ms after the one inside it (450ms, from
 * 240ms), and last the vermilion mark (200ms). Nothing moves after that. The form comes
 * in as one group (280ms, 8px) and is usable from the first frame: these are animations
 * of what is already there, nothing waits for them.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-si-panel] { animation: si-wipe 450ms ${EASE} backwards; }
  [data-si-line] { animation: si-line 500ms ${EASE} backwards; animation-delay: calc(120ms + var(--k) * 60ms); }
  [data-si-copy] { animation: si-fade 280ms ${EASE} 360ms backwards; }
  [data-si-axis] { animation: si-draw 220ms ${EASE} 160ms backwards; }
  [data-si-page] { animation: si-draw 450ms ${EASE} backwards; animation-delay: calc(240ms + var(--k) * 22ms); }
  [data-si-mark] { animation: si-mark 200ms ${EASE} 620ms backwards; }
  [data-si-form] { animation: si-rise 280ms ${EASE} 80ms backwards; }
}
@keyframes si-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes si-line { from { translate: 0 100%; } }
@keyframes si-fade { from { opacity: 0; } }
@keyframes si-draw { from { stroke-dashoffset: 1; } }
@keyframes si-mark { from { opacity: 0; scale: 0.8; } }
@keyframes si-rise { from { opacity: 0; translate: 0 8px; } }
`;

/** The spine's foot, where every page and both boards start. */
const GUTTER = { x: 180, y: 150 } as const;
const PAGES = 8;

/**
 * One page seen end-on, from the gutter: it rises close to the spine, turns over at its
 * top and falls to its free edge. Inner pages stand tall and narrow, outer ones lie wider
 * and lower, so together they read as a book held open.
 */
function pagePath(i: number, side: -1 | 1): string {
  const t = (i + 1) / PAGES;
  const dx = 34 + t * 132;
  const end = 34 + t * t * 78;
  const x = (d: number) => (GUTTER.x + side * d).toFixed(1);
  const rise = GUTTER.y - (GUTTER.y - end) * 0.95;
  return `M${GUTTER.x} ${GUTTER.y}C${x(dx * 0.04)} ${rise.toFixed(1)} ${x(dx * 0.62)} ${(end - 14 + t * 8).toFixed(1)} ${x(dx)} ${end.toFixed(1)}`;
}

/**
 * ★ An open book in fine line: a vertical spine, eight page contours each side curving
 * out of the gutter, the two boards under them, and one small vermilion mark at the
 * head of the spine. Ivory, with two pages each side picked out in lime. Decorative.
 */
function OpenBook() {
  const draw = { pathLength: 1, strokeDasharray: 1, fill: "none" } as const;
  return (
    // On a short window it gives up height first (the page scrolls only when it must).
    <svg
      aria-hidden
      viewBox="0 0 360 160"
      preserveAspectRatio="xMinYMax meet"
      className="max-h-[clamp(6rem,100dvh-37rem,11.5rem)] w-full max-w-[26rem] overflow-visible"
    >
      <g strokeWidth="1">
        {Array.from({ length: PAGES }, (_, i) =>
          ([-1, 1] as const).map((side) => (
            <path
              key={`${i}${side}`}
              data-si-page=""
              d={pagePath(i, side)}
              stroke={i === 2 || i === 5 ? LIME : IVORY}
              strokeOpacity={i === 2 || i === 5 ? 0.95 : 0.62}
              style={{ "--k": i } as CSSProperties}
              {...draw}
            />
          )),
        )}
      </g>
      {/* The boards: the covers lying open under the pages. */}
      {([-1, 1] as const).map((side) => (
        <path
          key={side}
          data-si-page=""
          d={`M${GUTTER.x} ${GUTTER.y + 4}L${GUTTER.x + side * 176} ${GUTTER.y - 8}`}
          stroke={IVORY}
          strokeWidth="1.5"
          style={{ "--k": PAGES } as CSSProperties}
          {...draw}
        />
      ))}
      <path
        data-si-axis=""
        d={`M${GUTTER.x} ${GUTTER.y + 4}V30`}
        stroke={IVORY}
        strokeWidth="1.5"
        {...draw}
      />
      <circle
        data-si-mark=""
        cx={GUTTER.x}
        cy="16"
        r="4.5"
        fill="#dc412c"
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
    </svg>
  );
}

/**
 * The headline: "GOOD TO" in the heavy sans, then "have you back." in the italic serif,
 * each risen out of its own mask (room kept for descenders and the italic's overhang).
 * Sized to the panel (container units): on a wide panel the second line holds on one
 * line; on a narrow one it wraps where the words do.
 */
function Headline({ className }: { className: string }) {
  const line = "block overflow-hidden pr-[0.12em] pb-[0.14em] -mb-[0.14em]";
  return (
    <p className={className}>
      <span className={line}>
        <span
          data-si-line=""
          style={{ "--k": 0 } as CSSProperties}
          className="block font-black uppercase"
        >
          <T k="signin.good" />
        </span>
      </span>
      <span className={line}>
        <em
          data-si-line=""
          style={{ "--k": 1 } as CSSProperties}
          className="block font-editorial text-[1.1em] leading-[0.98] font-normal tracking-[0.005em] italic"
        >
          <T k="signin.haveYou" /> <T k="signin.back" />
          <span className="text-vermilion">.</span>
        </em>
      </span>
    </p>
  );
}

/**
 * ★ The sign-in page's editorial side (from 768px): midnight blue, "THE READER'S CLUB"
 * over a rule, then headline, line and the open book held together in the middle, and a
 * second rule at the foot with the shop's statement. Ivory on midnight is 13:1. No
 * actions here: the form is on the other side. Decorative to a screen reader apart from
 * its words.
 */
export function SignInPanel() {
  return (
    <section
      data-si-panel=""
      className="@container hidden flex-col bg-[#202940] p-8 text-[#f3f0e7] md:flex lg:p-10"
    >
      <style href="signin-editorial" precedence="default">
        {CSS}
      </style>
      <p className="border-b border-[#f3f0e7]/30 pb-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
        <T k="signin.club" />
      </p>
      <div className="flex flex-1 flex-col justify-center py-7 lg:py-9">
        <Headline className="text-[clamp(2.5rem,12.5cqi,4.75rem)] leading-[0.92] tracking-[-0.035em]" />
        <p
          data-si-copy=""
          className="mt-5 max-w-[34ch] text-[0.9375rem] leading-relaxed text-[#f3f0e7]/80"
        >
          <T k="signin.panelLine" />
        </p>
        <div className="mt-8 lg:mt-10">
          <OpenBook />
        </div>
      </div>
      <p
        data-si-copy=""
        className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-[#f3f0e7]/30 pt-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase"
      >
        <span className="text-[#dce780]">
          <T k="signin.statement" />
        </span>
        <span className="text-[#f3f0e7]/70">
          <T k="home.statement.kicker" />
        </span>
      </p>
    </section>
  );
}

/** Below 768px: the same voice in one short band above the form, no artwork, no copy. */
export function SignInBand() {
  return (
    <div className="bg-[#202940] px-5 pt-4 pb-5 text-[#f3f0e7] md:hidden">
      <p className="text-[0.625rem] font-medium tracking-[0.16em] uppercase opacity-80">
        <T k="signin.club" />
      </p>
      <p className="mt-2 text-[1.75rem] leading-[1] tracking-[-0.03em]">
        <span className="font-black uppercase">
          <T k="signin.good" />
        </span>{" "}
        <em className="font-editorial text-[1.1em] font-normal italic">
          <T k="signin.haveYou" /> <T k="signin.back" />
          <span className="text-vermilion">.</span>
        </em>
      </p>
    </div>
  );
}
