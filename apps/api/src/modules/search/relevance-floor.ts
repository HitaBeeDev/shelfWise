import type { QueryParse } from "./parse-query.js";
import type { VectorHit } from "./vector-search.service.js";

/**
 * ★ The relevance floor (CHECKLIST 18): the vector half always has nearest neighbours,
 * so "xqzw nonexistent blorft" used to list 47 books. A cut on distance alone can't fix
 * it with this model: nonsense lands 0.51–0.84 from its nearest book, while real queries'
 * relevant books sit at a median of 0.61 (`pnpm search:floor`, search-eval/floor.json).
 *
 * So the vector hits count only when something backs the query up: a keyword, title or
 * author match, a parsed filter or preference, a resolved author or "like" book. Without
 * any of that, only a close nearest book does: real vector-only queries ("Bücher über den
 * Zweiten Weltkrieg", the catalog's descriptions are mostly English) measured 0.28–0.535,
 * nonsense 0.51 and up. Past this distance the search has no results, and the zero-result
 * state (popular suggestions) shows instead.
 *
 * Measured 2026-11-17 on 99 real queries and 20 nonsense ones: every real query keeps
 * its results (the farthest, "eine Familiensaga über mehrere Generationen" and "Murakmi",
 * at 0.535), 16 of 20 nonsense come back empty (the rest: three at 0.51–0.526, and
 * "lorem ipsum…" which matches a word). No nonsense query fell between 0.526 and 0.561,
 * hence 0.54. On the labelled eval set the floor changes no query. Rerun
 * `pnpm search:floor` after changing the model or the catalog.
 */
export const MAX_UNSUPPORTED_VECTOR_DISTANCE = 0.54;

/** Whether the query parsed into something the catalog understands (pure). */
export function hasParsedIntent(parse: Pick<QueryParse, "hard" | "soft">): boolean {
  return (
    Object.values(parse.hard).some((v) => v !== undefined) ||
    parse.soft.preferShort ||
    parse.soft.preferHardcover
  );
}

/** Whether the vector hits may join rank fusion (pure). */
export function keepVectorHits(
  hits: readonly VectorHit[],
  evidence: { keywords: boolean; parsed: boolean },
): boolean {
  if (evidence.keywords || evidence.parsed) return true;
  const nearest = hits[0]?.distance;
  return nearest !== undefined && nearest <= MAX_UNSUPPORTED_VECTOR_DISTANCE;
}
