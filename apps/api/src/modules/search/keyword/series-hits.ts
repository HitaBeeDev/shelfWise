import { type HardFilterContext, hardFilterSql } from "../hard-filters.js";
import type { HardConstraints } from "../query-parse/parsed-query.js";
import { type KeywordDb, type KeywordHit, toHits } from "./keyword-hits.js";

export const SERIES_LIMIT = 30;
/**
 * Minimum length for a series name found inside a longer query, so a short name ("Made")
 * needs the query to be about it, not merely contain the word.
 */
const SERIES_IN_QUERY_MIN_LENGTH = 6;

/**
 * Finds volumes whose titles don't name the series ("hunger games" → *Catching Fire*).
 * Matches either way round: the query inside the name, or a name of 6+ characters inside
 * the query. Series names are English; German series titles are found by title search.
 */
export async function seriesHits(
  db: KeywordDb,
  text: string,
  hard: HardConstraints,
  ctx: HardFilterContext = {},
  limit = SERIES_LIMIT,
): Promise<KeywordHit[]> {
  const needle = text.trim();
  if (needle.length < 3) return [];
  const rows = await db.$queryRaw<{ id: string; score: number }[]>`
    SELECT p.id::text, greatest(
        word_similarity(${needle}, s.name),
        CASE WHEN length(s.name) >= ${SERIES_IN_QUERY_MIN_LENGTH}
          THEN word_similarity(s.name, ${needle}) ELSE 0 END
      )::float8 AS score
    FROM products p
    JOIN works w ON w.id = p.work_id
    JOIN series s ON s.id = w.series_id
    WHERE (${needle} <% s.name
        OR (length(s.name) >= ${SERIES_IN_QUERY_MIN_LENGTH} AND s.name <% ${needle}))
      AND ${hardFilterSql(hard, ctx)}
    ORDER BY score DESC, w.series_position, p.rating_count DESC, p.id
    LIMIT ${limit}`;
  return toHits(rows);
}
