import { escapeLike } from "../../../common/sql.js";
import { Prisma } from "../../../generated/prisma/client.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";

export const SUGGEST_BOOKS = 5;
/**
 * Measured: "hobit" (0.63) and "harri poter" (0.56) pass; "murak" → "…to Murder" (0.5)
 * doesn't. At least 4 letters must be typed.
 */
const TITLE_SIMILARITY = 0.55;
const TITLE_TYPO_MIN_LENGTH = 4;

type SuggestDb = Pick<PrismaService, "$queryRaw">;

/** Title, original title, series and author-name matches; one edition per work. */
export async function suggestedBookIds(
  db: SuggestDb,
  q: string,
  authorIds: string[],
): Promise<string[]> {
  const escaped = escapeLike(q);
  const [starts, wordStarts] = [`${escaped}%`, `% ${escaped}%`];
  const typos = q.length >= TITLE_TYPO_MIN_LENGTH;
  const hits = await db.$queryRaw<{ id: string; workId: string }[]>`
    WITH hits AS (
      SELECT p.id, p.work_id, p.stock, p.rating_count,
        greatest(word_similarity(${q}, p.title), word_similarity(${q}, w.title)) AS sim,
        CASE
          WHEN p.title ILIKE ${starts} OR w.title ILIKE ${starts} THEN 0
          WHEN p.title ILIKE ${wordStarts} OR w.title ILIKE ${wordStarts} THEN 1
          WHEN ${typos} AND (word_similarity(${q}, p.title) >= ${TITLE_SIMILARITY}
            OR word_similarity(${q}, w.title) >= ${TITLE_SIMILARITY}) THEN 2
          ELSE 3
        END AS tier,
        -- The edition whose own title was typed beats one found by the original title
        (p.title ILIKE ${starts} OR p.title ILIKE ${wordStarts}
          OR word_similarity(${q}, p.title) >= ${TITLE_SIMILARITY}) AS own,
        -- Found by its series name: the series in order, before author name matches
        CASE WHEN s.name ILIKE ${starts} OR s.name ILIKE ${wordStarts}
          THEN w.series_position END AS series_position
      FROM products p JOIN works w ON w.id = p.work_id
      LEFT JOIN series s ON s.id = w.series_id
      WHERE p.is_active
        AND (p.title ILIKE ${starts} OR p.title ILIKE ${wordStarts}
          OR w.title ILIKE ${starts} OR w.title ILIKE ${wordStarts}
          OR s.name ILIKE ${starts} OR s.name ILIKE ${wordStarts}
          OR p.author_names ILIKE ${starts} OR p.author_names ILIKE ${wordStarts}
          OR (${typos} AND (word_similarity(${q}, p.title) >= ${TITLE_SIMILARITY}
            OR word_similarity(${q}, w.title) >= ${TITLE_SIMILARITY})))
    ), best AS (
      SELECT DISTINCT ON (work_id) * FROM hits
      ORDER BY work_id, tier, own DESC, sim DESC, (stock > 0) DESC, rating_count DESC, id
    )
    SELECT id::text, work_id::text AS "workId" FROM best
    ORDER BY tier, CASE WHEN tier = 3 THEN series_position END NULLS LAST,
      sim DESC, rating_count DESC, id
    LIMIT ${SUGGEST_BOOKS}`;
  const ids = hits.map((h) => h.id);
  if (ids.length < SUGGEST_BOOKS && authorIds.length > 0) {
    await fillFromAuthors(db, ids, new Set(hits.map((h) => h.workId)), authorIds);
  }
  return ids;
}

/** Suggested authors' books fill the rest, so a misspelt name ("Tolkein") still shows books. */
async function fillFromAuthors(
  db: SuggestDb,
  ids: string[],
  seen: Set<string>,
  authorIds: string[],
) {
  const rank = new Map(authorIds.map((id, i) => [id, i]));
  const byAuthor = (
    await db.$queryRaw<
      { id: string; workId: string; authorId: string; inStock: boolean; ratingCount: number }[]
    >`
      SELECT p.id::text, p.work_id::text AS "workId", pa.author_id::text AS "authorId",
        p.stock > 0 AS "inStock", p.rating_count AS "ratingCount"
      FROM products p JOIN product_authors pa ON pa.product_id = p.id
      WHERE p.is_active AND pa.role = 'AUTHOR'
        AND pa.author_id IN (${Prisma.join(authorIds.map((id) => Prisma.sql`${id}::uuid`))})`
  ).sort(
    (a, b) =>
      rank.get(a.authorId)! - rank.get(b.authorId)! ||
      Number(b.inStock) - Number(a.inStock) ||
      b.ratingCount - a.ratingCount ||
      a.id.localeCompare(b.id),
  );
  for (const row of byAuthor) {
    if (ids.length >= SUGGEST_BOOKS) break;
    if (seen.has(row.workId)) continue;
    seen.add(row.workId);
    ids.push(row.id);
  }
}
