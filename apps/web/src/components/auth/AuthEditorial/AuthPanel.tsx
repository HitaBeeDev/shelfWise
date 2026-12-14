"use client";

import { T } from "@/i18n/client/T";

import { TONE } from "./AuthEditorial.constants";
import { colours } from "./colours";
import { Headline } from "./Headline";

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Only with motion allowed. The form is usable from the first frame: these animate what is
 * already there, and nothing delays the route change.
 */
export const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-au-panel] { animation: au-wipe 350ms ${EASE} backwards; }
  [data-au-line] { animation: au-line 450ms ${EASE} backwards; animation-delay: calc(120ms + var(--k) * 60ms); }
  [data-au-copy] { animation: au-rise 220ms ${EASE} 300ms backwards; }
  [data-au-form] { animation: au-rise 240ms ${EASE} 60ms backwards; }
}
@keyframes au-wipe { from { opacity: 0; clip-path: inset(0 100% 0 0); } to { opacity: 1; clip-path: inset(0 0 0 0); } }
@keyframes au-line { from { translate: 0 100%; } }
@keyframes au-rise { from { opacity: 0; translate: 0 6px; } }
`;

/**
 */
export function AuthPanel() {
  return (
    <section
      data-au-panel=""
      style={colours(TONE)}
      className="@container hidden flex-col p-8 transition-[background-color,color] duration-300 ease-page motion-reduce:transition-none md:flex lg:p-10"
    >
      <style href="auth-editorial" precedence="default">
        {CSS}
      </style>
      <p className="border-b border-current/30 pb-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
        <T k="signin.club" />
      </p>
      <div className="flex flex-1 flex-col justify-center py-[clamp(2rem,6dvh,4rem)]">
        <Headline tone={TONE} />
        <p
          data-au-copy=""
          className="mt-8 max-w-[34ch] text-[0.9375rem] leading-relaxed opacity-80 lg:mt-10"
        >
          <T k={TONE.line} />
        </p>
      </div>
      <p
        data-au-copy=""
        className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-current/30 pt-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase"
      >
        <span style={{ color: TONE.statement }} className="transition-colors duration-300">
          <T k="signin.statement" />
        </span>
        <span className="opacity-70">
          <T k="home.statement.kicker" />
        </span>
      </p>
    </section>
  );
}
