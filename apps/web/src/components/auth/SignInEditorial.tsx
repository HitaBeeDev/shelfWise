import type { CSSProperties } from "react";

import { T } from "@/i18n/client";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The sign-in page's entrance, about 700ms with the phases overlapping, and only with
 * motion allowed. The midnight panel wipes open from the left (450ms); the headline's two
 * lines rise out of their masks 60ms apart (500ms, from 120ms); the line under them and
 * the foot fade in. The form comes in as one group (280ms, 8px) and is usable from the
 * first frame: these are animations of what is already there, nothing waits for them.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-si-panel] { animation: si-wipe 450ms ${EASE} backwards; }
  [data-si-line] { animation: si-line 500ms ${EASE} backwards; animation-delay: calc(120ms + var(--k) * 60ms); }
  [data-si-copy] { animation: si-fade 280ms ${EASE} 360ms backwards; }
  [data-si-form] { animation: si-rise 280ms ${EASE} 80ms backwards; }
}
@keyframes si-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes si-line { from { translate: 0 100%; } }
@keyframes si-fade { from { opacity: 0; } }
@keyframes si-rise { from { opacity: 0; translate: 0 8px; } }
`;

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
 * ★ The sign-in page's editorial side (from 768px): midnight blue and type alone.
 * "THE READER'S CLUB" over a rule at the top; the headline and its line held in the
 * middle, with open space round them; a second rule at the foot with the
 * shop's statement. No artwork: the headline is the one thing to look at. Ivory on
 * midnight is 13:1. No actions here: the form is on the other side.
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
      <div className="flex flex-1 flex-col justify-center py-[clamp(2rem,6dvh,4rem)]">
        <Headline className="text-[clamp(2.5rem,13.25cqi,5rem)] leading-[0.92] tracking-[-0.035em]" />
        <p
          data-si-copy=""
          className="mt-8 max-w-[34ch] text-[0.9375rem] leading-relaxed text-[#f3f0e7]/80 lg:mt-10"
        >
          <T k="signin.panelLine" />
        </p>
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

/** Below 768px: the same voice in one short band above the form, no copy. */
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
