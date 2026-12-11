"use client";

import { Tone } from "./AuthEditorial.types";

/**
 */
export const TONES = {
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
