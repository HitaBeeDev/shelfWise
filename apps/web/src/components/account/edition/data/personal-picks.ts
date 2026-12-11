import type { PersonalShelf } from "@shelfwise/shared";

const RECOMMENDATION_SHELVES = new Set<PersonalShelf["kind"]>([
  "NEXT_IN_SERIES",
  "MORE_BY_AUTHORS",
  "PICKED_FOR_YOU",
  "SIMILAR_TO_VIEWED",
]);

/**
 * "Recently viewed" is history, never a recommendation.
 */
export function personalPicks(shelves: PersonalShelf[], max = 6) {
  const seen = new Set<string>();
  return shelves
    .filter((s) => RECOMMENDATION_SHELVES.has(s.kind))
    .flatMap((s) => s.books)
    .filter((b) => b.book.stock > 0 && !seen.has(b.book.workId) && !!seen.add(b.book.workId))
    .slice(0, max);
}
