import type { SearchConstraint } from "@shelfwise/shared";

import type { HardConstraints, QueryParse } from "./parsed-query.js";

/** Which hard-constraint fields belong to each chip, for "remove this chip". */
const FIELDS: Record<
  Exclude<SearchConstraint, "like" | "author" | "short" | "gift">,
  (keyof HardConstraints)[]
> = {
  price: ["priceMinCents", "priceMaxCents"],
  pages: ["pagesMax"],
  language: ["language"],
  genre: ["genre"],
  format: ["format"],
  year: ["publishedYearMin", "publishedYearMax"],
};

/**
 * Drops the constraints the user removed (a chip's ×, `?ignore=price,language`). The
 * phrases stay out of `semanticText`: "under €15" with price ignored is not embedded.
 */
export function withoutIgnored(parse: QueryParse, ignore: readonly SearchConstraint[]): QueryParse {
  if (ignore.length === 0) return parse;
  const hard = { ...parse.hard };
  for (const constraint of ignore) {
    if (constraint === "like" || constraint === "author") continue;
    if (constraint === "short" || constraint === "gift") continue;
    for (const field of FIELDS[constraint]) delete hard[field];
  }
  const { authorText, likeText, ...rest } = parse;
  return {
    ...rest,
    hard,
    soft: {
      preferShort: parse.soft.preferShort && !ignore.includes("short"),
      preferHardcover: parse.soft.preferHardcover && !ignore.includes("gift"),
    },
    ...(authorText && !ignore.includes("author") ? { authorText } : {}),
    ...(likeText && !ignore.includes("like") ? { likeText } : {}),
    chips: parse.chips.filter((c) => !ignore.includes(c.constraint)),
  };
}
