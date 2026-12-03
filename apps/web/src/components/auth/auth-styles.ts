/* The account pages' shared class strings (sign-in, register). */

/**
 * Square fields, 48px, a neutral ink frame on a warm white. On focus the frame darkens
 * and a 2px ink line draws in from the left along the bottom (180ms); nothing changes size.
 */
export const authFieldClass =
  "h-12 rounded-none border-ink/50 bg-surface/70 px-3.5 text-[0.9375rem] transition-[border-color,background-color] duration-[180ms] focus-visible:border-ink focus-visible:bg-surface focus-visible:ring-0 aria-invalid:border-vermilion-deep aria-invalid:focus-visible:ring-0";

/** The form-level error: a thin vermilion bar and a faint tint, no box, no shake. */
export const authErrorClass =
  "rounded-none border-0 border-l-2 border-vermilion bg-vermilion/[0.06] text-ink";

/** A quiet underlined link (forgot password, the other account page). */
export const authLinkClass =
  "underline decoration-ink/25 underline-offset-4 transition-[color,text-decoration-color] duration-[160ms] hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
