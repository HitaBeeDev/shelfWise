import { type HardFilterContext, hardFilterSql } from "../hard-filters.js";
import type { HardConstraints } from "../query-parse/parsed-query.js";
import { type KeywordDb, type KeywordHit, toHits } from "./keyword-hits.js";

export const TITLE_LIMIT = 20;

/** `<%`: word similarity ≥ 0.6, served by products_title_trgm_idx, so typos still match. */
export async function titleHits(
  db: KeywordDb,
  text: string,
  hard: HardConstraints,
  ctx: HardFilterContext = {},
  limit = TITLE_LIMIT,
): Promise<KeywordHit[]> {
  const needle = text.trim();
  if (needle.length < 3) return [];
  const rows = await db.$queryRaw<{ id: string; score: number }[]>`
    SELECT p.id::text, word_similarity(${needle}, p.title)::float8 AS score
    FROM products p
    WHERE ${needle} <% p.title AND ${hardFilterSql(hard, ctx)}
    ORDER BY score DESC, p.id
    LIMIT ${limit}`;
  return toHits(rows);
}
