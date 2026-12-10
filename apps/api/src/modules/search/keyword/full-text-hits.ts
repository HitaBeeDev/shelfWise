import { type HardFilterContext, hardFilterSql } from "../hard-filters.js";
import type { HardConstraints } from "../query-parse/parsed-query.js";
import { type KeywordDb, type KeywordHit, toHits } from "./keyword-hits.js";
import { toPrefixTsQuery } from "./keyword-text.js";

export const FULL_TEXT_LIMIT = 50;

/** Prefix matches over title, authors, description and publisher (search_vector). */
export async function fullTextHits(
  db: KeywordDb,
  text: string,
  hard: HardConstraints,
  ctx: HardFilterContext = {},
  limit = FULL_TEXT_LIMIT,
): Promise<KeywordHit[]> {
  const tsquery = toPrefixTsQuery(text);
  if (!tsquery) return [];
  const rows = await db.$queryRaw<{ id: string; score: number }[]>`
    SELECT p.id::text, ts_rank(p.search_vector, q.query)::float8 AS score
    FROM products p, to_tsquery('simple', ${tsquery}) AS q(query)
    WHERE p.search_vector @@ q.query AND ${hardFilterSql(hard, ctx)}
    ORDER BY score DESC, p.id
    LIMIT ${limit}`;
  return toHits(rows);
}
