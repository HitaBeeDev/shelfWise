import type { CoverState } from "./discovery.types";

export const quietProps = (state: CoverState) =>
  state === "off" || state === "out" ? { "aria-hidden": true as const, inert: true } : {};
