import type { CSSProperties } from "react";

import { T } from "@/i18n/client";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const INK = "#202940";
const IVORY = "#f3f0e7";

/**
 * The sign-in page's entrance, about 700ms with the phases overlapping, and only with
 * motion allowed. The midnight panel wipes open from the left (450ms); its three headline
 * lines rise out of their masks 60ms apart (500ms, from 120ms); the line under them
 * fades in; the spines rise 8px one after another (300ms, 35ms apart, from 250ms). The
 * form comes in as one group (280ms, 8px), and is usable from the first frame: these are
 * animations of what is already there, nothing waits for them.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-si-panel] { animation: si-wipe 450ms ${EASE} backwards; }
  [data-si-line] { animation: si-line 500ms ${EASE} backwards; animation-delay: calc(120ms + var(--k) * 60ms); }
  [data-si-copy] { animation: si-fade 280ms ${EASE} 360ms backwards; }
  [data-si-spine] { animation: si-rise 300ms ${EASE} backwards; animation-delay: calc(250ms + var(--k) * 35ms); }
  [data-si-form] { animation: si-rise 280ms ${EASE} 80ms backwards; }
}
@keyframes si-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes si-line { from { translate: 0 100%; } }
@keyframes si-fade { from { opacity: 0; } }
@keyframes si-rise { from { opacity: 0; translate: 0 8px; } }
`;

/** Six spines on a shelf: palette colours, each with a thin band; the last one leans. */
const SPINES = [
  { x: 0, w: 34, h: 84, fill: "#dce780" },
  { x: 38, w: 46, h: 104, fill: "#8e95dd" },
  { x: 88, w: 28, h: 72, fill: "#e8d5cc" },
  { x: 120, w: 40, h: 92, fill: IVORY },
  { x: 164, w: 32, h: 76, fill: "#cfe0d6" },
] as const;

function Shelf() {
  const floor = 112;
  return (
    <svg aria-hidden viewBox="0 0 300 116" className="mt-auto w-full max-w-[22rem]">
      {SPINES.map((s, k) => (
        <g key={k} data-si-spine="" style={{ "--k": k } as CSSProperties}>
          <rect x={s.x} y={floor - s.h} width={s.w} height={s.h} fill={s.fill} />
          <rect
            x={s.x + s.w * 0.25}
            y={floor - s.h + 14}
            width={s.w * 0.5}
            height="2"
            fill={INK}
            opacity="0.55"
          />
        </g>
      ))}
      {/* The sixth leans on the fifth. */}
      <g data-si-spine="" style={{ "--k": 5 } as CSSProperties}>
        <rect
          x="212"
          y={floor - 76}
          width="30"
          height="76"
          fill="#dc412c"
          transform={`rotate(-11 212 ${floor})`}
        />
      </g>
      <path d={`M0 ${floor + 1}H300`} stroke={IVORY} strokeOpacity="0.7" strokeWidth="1.5" />
    </svg>
  );
}

/** The headline's three lines, each risen out of its own mask (room kept for descenders). */
function Headline({ className }: { className: string }) {
  const line = "block overflow-hidden pr-[0.08em] pb-[0.12em] -mb-[0.12em]";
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
          className="block font-editorial text-[1.1em] font-normal tracking-[0.005em] italic"
        >
          <T k="signin.haveYou" />
        </em>
      </span>
      <span className={line}>
        <em
          data-si-line=""
          style={{ "--k": 2 } as CSSProperties}
          className="block font-editorial text-[1.1em] font-normal tracking-[0.005em] italic"
        >
          <T k="signin.back" />
          <span className="text-vermilion">.</span>
        </em>
      </span>
    </p>
  );
}

/**
 * ★ The sign-in page's editorial side (from 768px): midnight blue, "THE READER'S CLUB",
 * "GOOD TO / have you / back." in the catalog's two voices with the vermilion stop, one
 * line, and a small geometric shelf at the foot. Ivory on midnight is 13:1. No actions
 * here: the form is on the other side. Decorative to a screen reader apart from its words.
 */
export function SignInPanel() {
  return (
    <section
      data-si-panel=""
      className="hidden flex-col bg-[#202940] p-8 text-[#f3f0e7] md:flex lg:p-10"
    >
      <style href="signin-editorial" precedence="default">
        {CSS}
      </style>
      <p className="border-b border-[#f3f0e7]/30 pb-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
        <T k="signin.club" />
      </p>
      <Headline className="mt-8 text-[clamp(2.75rem,1rem+3.4vw,4.5rem)] leading-[0.92] tracking-[-0.04em]" />
      <p
        data-si-copy=""
        className="mt-6 max-w-[28ch] text-[0.9375rem] leading-relaxed text-[#f3f0e7]/80"
      >
        <T k="signin.panelLine" />
      </p>
      <div className="flex flex-1 items-end pt-10">
        <Shelf />
      </div>
    </section>
  );
}

/** Below 768px: the same voice in one short band above the form, no shelf, no copy. */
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
