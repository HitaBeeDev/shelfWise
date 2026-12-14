"use client";

import { T } from "@/i18n/client/T";

import { TONE } from "./AuthEditorial.constants";
import { colours } from "./colours";

export function AuthBand() {
  return (
    <div
      style={colours(TONE)}
      className="px-5 pt-4 pb-5 transition-[background-color,color] duration-300 ease-page motion-reduce:transition-none md:hidden"
    >
      <p className="text-[0.625rem] font-medium tracking-[0.16em] uppercase opacity-80">
        <T k="signin.club" />
      </p>
      <p className="mt-2 text-[1.75rem] leading-[1] tracking-[-0.03em]">
        <span className="font-black uppercase">
          <T k={TONE.heavy} />
        </span>{" "}
        <em className="font-editorial text-[1.1em] font-normal italic">
          {TONE.italic.map((k, i) => (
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
