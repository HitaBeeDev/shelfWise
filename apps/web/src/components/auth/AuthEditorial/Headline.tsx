"use client";

import type { CSSProperties } from "react";

import { T } from "@/i18n/client/T";

import { Tone } from "./AuthEditorial.types";

/**
 * Sized with container units, so on a wide panel each line holds on one line.
 */
export function Headline({ tone }: { tone: Tone }) {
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
