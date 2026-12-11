"use client";

import { T } from "@/i18n/client/T";

import { TONES } from "./AuthEditorial.constants";
import { colours } from "./colours";
import { useTone } from "./use-tone";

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
