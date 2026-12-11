import type { SearchConstraint } from "@shelfwise/shared";

/**
 * Never relaxed by the API (fallback.ts `NEVER_RELAXED` + author): a result always fits
 * these. Everything else shapes the results but is dropped, visibly, when nothing matches
 * it all (the "Nothing on the shelf matches all of that" page).
 */
export const STRICT: ReadonlySet<SearchConstraint> = new Set([
  "price",
  "pages",
  "language",
  "author",
]);

export const isStrictConstraint = (c: SearchConstraint) => STRICT.has(c);
