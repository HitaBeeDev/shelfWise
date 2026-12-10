import { type HardFilterContext, hardFilterSql } from "../hard-filters.js";
import type { HardConstraints } from "../query-parse/parsed-query.js";
import type { KeywordDb, KeywordHit } from "./keyword-hits.js";
import { TITLE_LIMIT } from "./title-hits.js";

const WHOLE_TITLE_SIMILARITY = 0.5;

export interface OtherTitleHits {
  originalTitle: KeywordHit[];
  translatedTitle: KeywordHit[];
  wholeOtherTitle: KeywordHit[];
}

/**
 * Editions whose own title doesn't match but whose work's original title or another
 * edition's title does, so "Project Hail Mary" finds *Der Astronaut*.
 *
 * `wholeOtherTitle` is a second vote when the query is most of that title, mirroring the
 * two votes an own title gets (trigrams and full text); with one vote *Der Astronaut*
 * came 4th for "Project Hail Mary auf Deutsch".
 *
 * Skipped for works with an edition matching by its own title within the filters:
 * otherwise the cheaper English edition would be shown for a German title.
 */
export async function otherTitleHits(
  db: KeywordDb,
  text: string,
  hard: HardConstraints,
  ctx: HardFilterContext = {},
  limit = TITLE_LIMIT,
): Promise<OtherTitleHits> {
  const needle = text.trim();
  if (needle.length < 3) return { originalTitle: [], translatedTitle: [], wholeOtherTitle: [] };
  const rows = await db.$queryRaw<
    { id: string; score: number; original: boolean; whole: boolean }[]
  >`
    WITH candidates AS (
      SELECT p.id, p.work_id, p.title FROM products p WHERE ${hardFilterSql(hard, ctx)}
    ), names AS (
      SELECT w.id AS work_id, w.title, true AS original FROM works w
      WHERE w.id IN (SELECT work_id FROM candidates) AND ${needle} <% w.title
      UNION
      SELECT e.work_id, e.title, false FROM products e
      WHERE e.is_active AND e.work_id IN (SELECT work_id FROM candidates)
        AND ${needle} <% e.title
    ), best AS (
      SELECT DISTINCT ON (c.id) c.id, word_similarity(${needle}, n.title) AS score,
        n.original, similarity(${needle}, n.title) >= ${WHOLE_TITLE_SIMILARITY} AS whole
      FROM candidates c
      JOIN names n ON n.work_id = c.work_id AND lower(n.title) <> lower(c.title)
      WHERE NOT EXISTS (
        SELECT 1 FROM candidates own
        WHERE own.work_id = c.work_id AND ${needle} <% own.title
      )
      ORDER BY c.id, score DESC, n.original DESC
    )
    SELECT id::text, score::float8 AS score, original, whole FROM best
    ORDER BY score DESC, id
    LIMIT ${limit}`;
  const hit = (row: { id: string; score: number }) => ({
    id: row.id,
    score: Number(row.score),
  });
  return {
    originalTitle: rows.filter((r) => r.original).map(hit),
    translatedTitle: rows.filter((r) => !r.original).map(hit),
    wholeOtherTitle: rows.filter((r) => r.whole).map(hit),
  };
}
