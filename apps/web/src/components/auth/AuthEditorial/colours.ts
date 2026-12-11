import type { CSSProperties } from "react";

import { Tone } from "./AuthEditorial.types";

export const colours = (tone: Tone): CSSProperties => ({
  backgroundColor: tone.bg,
  color: tone.fg,
});
