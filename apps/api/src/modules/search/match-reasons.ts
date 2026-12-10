import type { SearchConstraint } from "@shelfwise/shared";

import type { LikeBook } from "./like-book.service.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import type { RerankedResult } from "./rerank.js";

const MAX_REASONS = 4;
const NOT_REASONS = new Set<SearchConstraint>(["like", "short", "gift"]);

export interface SeriesRef {
  name: string;
  position: number;
}

export function matchReasons(
  result: RerankedResult,
  parse: QueryParse,
  likeBook: LikeBook | null,
  series?: SeriesRef,
): string[] {
  const reasons: string[] = [];
  if (likeBook) reasons.push(`similar to ${likeBook.title}`);
  if (result.ranks.title) reasons.push("title match");
  else if (result.ranks.originalTitle) reasons.push("original title match");
  else if (result.ranks.translatedTitle) reasons.push("translated title match");
  else if (result.ranks.author) reasons.push("author match");
  else if (result.ranks.series && series) {
    reasons.push(`book ${series.position} of ${series.name}`);
  } else if (result.ranks.publisher) reasons.push("publisher match");
  else if (result.ranks.fullText && result.ranks.vector) reasons.push("matches your words");
  // Filters hold for every result, so their chips are reasons. Soft preferences only
  // reorder, so they appear below only on the books they fit.
  for (const chip of parse.chips) {
    if (!NOT_REASONS.has(chip.constraint)) reasons.push(chip.label.toLowerCase());
  }
  if (result.boosts.preferShort) reasons.push("short read");
  if (result.boosts.preferHardcover) reasons.push("hardcover");
  if ((result.boosts.rating ?? 0) > 0) reasons.push("well rated");
  return reasons.slice(0, MAX_REASONS);
}
