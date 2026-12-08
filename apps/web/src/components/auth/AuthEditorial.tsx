"use client";

import type { CSSProperties } from "react";

import { T, useShopPathname } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Only with motion allowed. The form is usable from the first frame: these animate what is
 * already there, and nothing delays the route change.
 */
const CSS = `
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

interface Tone {
  /** Fixed: the same in the dark theme. */
  bg: string;
  fg: string;
  statement: string;
  heavy: MessageKey;
  italic: MessageKey[];
  line: MessageKey;
}

/**
 */
const TONES = {
  signin: {
    bg: "#202940",
    fg: "#f3f0e7",
    statement: "#dce780",
    heavy: "signin.good",
    italic: ["signin.haveYou", "signin.back"],
    line: "signin.panelLine",
  },
  register: {
    bg: "#909dec",
    fg: "#171714",
    statement: "#171714",
    heavy: "register.panelHeavy",
    italic: ["register.panelItalic"],
    line: "register.panelLine",
  },
} satisfies Record<string, Tone>;

type ToneName = keyof typeof TONES;

function useTone(): ToneName {
  return useShopPathname().startsWith("/auth/register") ? "register" : "signin";
}

const colours = (tone: Tone): CSSProperties => ({ backgroundColor: tone.bg, color: tone.fg });

/**
 * Sized with container units, so on a wide panel each line holds on one line.
 */
function Headline({ tone }: { tone: Tone }) {
  const line = "block overflow-hidden pr-[0.12em] pb-[0.14em] -mb-[0.14em]";
  return (
    <p className="text-[clamp(2.5rem,13.25cqi,5rem)] leading-[0.92] tracking-[-0.035em]">
      <span className={line}>
        <span
          data-au-line=""
          style={{ "--k": 0 } as CSSProperties}
          className="block font-black uppercase"
        >
          <T k={tone.heavy} />
        </span>
      </span>
      <span className={line}>
        <em
          data-au-line=""
          style={{ "--k": 1 } as CSSProperties}
          className="block font-editorial text-[1.1em] leading-[0.98] font-normal tracking-[0.005em] italic"
        >
          {tone.italic.map((k, i) => (
            <span key={k}>
              {i > 0 && " "}
              <T k={k} />
            </span>
          ))}
          <span className="text-vermilion">.</span>
        </em>
      </span>
    </p>
  );
}

/**
 */
export function AuthPanel() {
  const name = useTone();
  const tone = TONES[name];
  return (
    <section
      data-au-panel=""
      style={colours(tone)}
      className="@container hidden flex-col p-8 transition-[background-color,color] duration-300 ease-page motion-reduce:transition-none md:flex lg:p-10"
    >
      <style href="auth-editorial" precedence="default">
        {CSS}
      </style>
      <p className="border-b border-current/30 pb-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
        <T k="signin.club" />
      </p>
      {/* Keyed: on the way from one page to the other the new words rise in. */}
      <div key={name} className="flex flex-1 flex-col justify-center py-[clamp(2rem,6dvh,4rem)]">
        <Headline tone={tone} />
        <p
          data-au-copy=""
          className="mt-8 max-w-[34ch] text-[0.9375rem] leading-relaxed opacity-80 lg:mt-10"
        >
          <T k={tone.line} />
        </p>
      </div>
      <p
        data-au-copy=""
        className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-current/30 pt-3 text-[0.6875rem] font-medium tracking-[0.16em] uppercase"
      >
        <span style={{ color: tone.statement }} className="transition-colors duration-300">
          <T k="signin.statement" />
        </span>
        <span className="opacity-70">
          <T k="home.statement.kicker" />
        </span>
      </p>
    </section>
  );
}

export function AuthBand() {
  const name = useTone();
  const tone = TONES[name];
  return (
    <div
      style={colours(tone)}
      className="px-5 pt-4 pb-5 transition-[background-color,color] duration-300 ease-page motion-reduce:transition-none md:hidden"
    >
      <p className="text-[0.625rem] font-medium tracking-[0.16em] uppercase opacity-80">
        <T k="signin.club" />
      </p>
      <p key={name} className="mt-2 text-[1.75rem] leading-[1] tracking-[-0.03em]">
        <span className="font-black uppercase">
          <T k={tone.heavy} />
        </span>{" "}
        <em className="font-editorial text-[1.1em] font-normal italic">
          {tone.italic.map((k, i) => (
            <span key={k}>
              {i > 0 && " "}
              <T k={k} />
            </span>
          ))}
          <span className="text-vermilion">.</span>
        </em>
      </p>
    </div>
  );
}
