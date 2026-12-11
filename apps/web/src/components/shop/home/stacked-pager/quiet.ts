import type { State } from "./stacked-pager.types";

/** A stacked item that isn't the current one stays laid out but out of reach. */
export function quiet(state: State) {
  return state === "off" || state === "out" ? { "aria-hidden": true as const, inert: true } : {};
}
