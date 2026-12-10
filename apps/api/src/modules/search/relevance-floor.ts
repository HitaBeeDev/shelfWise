import type { QueryParse } from "./query-parse/parsed-query.js";
import type { VectorHit } from "./vector-search.service.js";

/**
 * The vector half always has nearest neighbours, so nonsense used to list 47 books. A
 * distance cut alone can't fix it with this model: nonsense lands 0.51–0.84 away, while
 * relevant books sit at a median of 0.61. So vector hits only count when something else
 * backs the query (a keyword match, filter, resolved author or "like" book), or when the
 * nearest book is closer than this.
 *
 * Measured 2026-11-17 on 99 real and 20 nonsense queries: real vector-only queries reached
 * at most 0.535 and no nonsense fell between 0.526 and 0.561, hence 0.54. Rerun
 * `pnpm search:floor` after changing the model or the catalog.
 */
export const MAX_UNSUPPORTED_VECTOR_DISTANCE = 0.54;

export function hasParsedIntent(parse: Pick<QueryParse, "hard" | "soft">): boolean {
  return (
    Object.values(parse.hard).some((v) => v !== undefined) ||
    parse.soft.preferShort ||
    parse.soft.preferHardcover
  );
}

export function keepVectorHits(
  hits: readonly VectorHit[],
  evidence: { keywords: boolean; parsed: boolean },
): boolean {
  if (evidence.keywords || evidence.parsed) return true;
  const nearest = hits[0]?.distance;
  return nearest !== undefined && nearest <= MAX_UNSUPPORTED_VECTOR_DISTANCE;
}
