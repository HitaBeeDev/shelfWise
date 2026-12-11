import type { Collection } from "@shelfwise/shared";

import { covered } from "./covered";
import { Pick } from "./home-data.types";

export function picksFrom(
  collections: Collection[],
  kind: Collection["kind"],
  limit: number,
): Pick[] {
  const seen = new Set<string>();
  return collections
    .filter((c) => c.kind === kind)
    .toSorted((a, b) => Number(b.slug === "staff-picks") - Number(a.slug === "staff-picks"))
    .flatMap((c) => c.books)
    .filter(
      (e): e is Pick =>
        !!e.note &&
        e.book.stock > 0 &&
        covered(e.book) &&
        !seen.has(e.book.workId) &&
        !!seen.add(e.book.workId),
    )
    .slice(0, limit);
}
