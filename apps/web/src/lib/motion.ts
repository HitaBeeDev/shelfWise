/** The shop's one easing (`ease-page`), for animations written in script or CSS strings. */
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Whether the reader asked for less motion (read at the moment of an interaction). */
export const reducedMotion = () =>
  typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
