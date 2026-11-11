import type { HardConstraints } from "./parse-query.js";

/**
 * Never relaxed, not even to avoid an empty page (CHECKLIST 12.2/12.3): money, length and
 * language are what the shopper can't work around. The author is never relaxed either; it
 * travels in HardFilterContext, which the fallback passes through unchanged.
 */
export const NEVER_RELAXED = [
  "priceMinCents",
  "priceMaxCents",
  "pagesMax",
  "language",
] as const satisfies readonly (keyof HardConstraints)[];

export type RelaxedConstraint = Exclude<keyof HardConstraints, (typeof NEVER_RELAXED)[number]>;

/**
 * The constraints the zero-result fallback still applies: price, pages and language stay;
 * genre, format and year go (along with the soft preferences and the free text, which the
 * fallback doesn't use). Pure.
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
