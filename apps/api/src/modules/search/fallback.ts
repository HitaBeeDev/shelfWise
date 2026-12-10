import type { HardConstraints } from "./query-parse/parsed-query.js";

/**
 * Never relaxed, even to avoid an empty page: shoppers can't work around money, length or
 * language. The author isn't relaxed either; it travels in HardFilterContext unchanged.
 */
export const NEVER_RELAXED = [
  "priceMinCents",
  "priceMaxCents",
  "pagesMax",
  "language",
] as const satisfies readonly (keyof HardConstraints)[];

export type RelaxedConstraint = Exclude<keyof HardConstraints, (typeof NEVER_RELAXED)[number]>;

/**
 * Genre, format and year are dropped; price, pages and language stay.
 */
export function relaxForFallback(hard: HardConstraints): {
  hard: HardConstraints;
  relaxed: RelaxedConstraint[];
} {
  const kept: HardConstraints = {};
  const relaxed: RelaxedConstraint[] = [];
  for (const [key, value] of Object.entries(hard) as [keyof HardConstraints, unknown][]) {
    if (value === undefined) continue;
    if ((NEVER_RELAXED as readonly string[]).includes(key)) {
      Object.assign(kept, { [key]: value });
    } else {
      relaxed.push(key as RelaxedConstraint);
    }
  }
  return { hard: kept, relaxed };
}
