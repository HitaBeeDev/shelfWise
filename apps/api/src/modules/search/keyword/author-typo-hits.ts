import { Prisma } from "../../../generated/prisma/client.js";
import { type HardFilterContext, hardFilterSql } from "../hard-filters.js";
import type { HardConstraints } from "../query-parse/parsed-query.js";
import { authorTypoDistance, isNameLike } from "./author-typo.js";
import { byDistance, type KeywordDb, type KeywordHit } from "./keyword-hits.js";

export const AUTHOR_LIMIT = 20;
/** Trigram pre-filter for author typos: loose, authorTypoDistance() decides. */
const AUTHOR_CANDIDATE_SIMILARITY = 0.3;

/**
 * A short query naming an author, typos allowed ("Tolkein"). Pre-filtered by trigram,
 * confirmed with authorTypoDistance(). Queries longer than a name skip the database.
 */
export async function authorTypoHits(
  db: KeywordDb,
  text: string,
  hard: HardConstraints,
  ctx: HardFilterContext = {},
  limit = AUTHOR_LIMIT,
): Promise<KeywordHit[]> {
  const needle = text.trim();
  if (!isNameLike(needle)) return [];
  const candidates = await db.$queryRaw<{ id: string; name: string }[]>`
    SELECT a.id::text, a.name FROM authors a
    WHERE word_similarity(${needle}, a.name) >= ${AUTHOR_CANDIDATE_SIMILARITY}
    ORDER BY word_similarity(${needle}, a.name) DESC, a.id
    LIMIT 10`;
  const authors = candidates
    .map((a) => ({ id: a.id, distance: authorTypoDistance(needle, a.name) }))
    .filter((a): a is { id: string; distance: number } => a.distance !== null)
    .sort((a, b) => a.distance - b.distance);
  if (authors.length === 0) return [];
  // A book by two matched authors comes twice; rank fusion counts it once.
  const rows = await db.$queryRaw<{ id: string; authorId: string }[]>`
    SELECT p.id::text, pa.author_id::text AS "authorId"
    FROM products p JOIN product_authors pa ON pa.product_id = p.id
    WHERE pa.author_id IN (${Prisma.join(authors.map((a) => Prisma.sql`${a.id}::uuid`))})
      AND ${hardFilterSql(hard, ctx)}
    ORDER BY p.rating_count DESC, p.rating_avg DESC, p.id`;
  const distance = new Map(authors.map((a) => [a.id, a.distance]));
  return byDistance(
    rows.map((row) => ({ id: row.id, distance: distance.get(row.authorId)! })),
    limit,
  );
}
