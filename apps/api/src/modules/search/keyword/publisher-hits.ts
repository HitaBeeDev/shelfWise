import { Prisma } from "../../../generated/prisma/client.js";
import { type HardFilterContext, hardFilterSql } from "../hard-filters.js";
import type { HardConstraints } from "../query-parse/parsed-query.js";
import { byDistance, type KeywordDb, type KeywordHit } from "./keyword-hits.js";
import { meaningfulWords } from "./keyword-text.js";
import { publisherDistance } from "./publisher-match.js";

export const PUBLISHER_LIMIT = 20;
/** Trigram pre-filter for publisher names: loose, publisherDistance() decides. */
const PUBLISHER_CANDIDATE_SIMILARITY = 0.3;

/**
 * A short query naming a publisher, typos allowed ("Diogens"): pre-filtered by trigram,
 * confirmed word by word with publisherDistance().
 */
export async function publisherHits(
  db: KeywordDb,
  text: string,
  hard: HardConstraints,
  ctx: HardFilterContext = {},
  limit = PUBLISHER_LIMIT,
): Promise<KeywordHit[]> {
  const needle = meaningfulWords(text).join(" ");
  if (!needle) return [];
  const candidates = await db.$queryRaw<{ publisher: string }[]>`
    SELECT DISTINCT p.publisher FROM products p
    WHERE p.is_active
      AND word_similarity(${needle}, p.publisher) >= ${PUBLISHER_CANDIDATE_SIMILARITY}`;
  const distance = new Map(
    candidates.flatMap(({ publisher }) => {
      const d = publisherDistance(needle, publisher);
      return d === null ? [] : [[publisher, d] as const];
    }),
  );
  if (distance.size === 0) return [];
  const rows = await db.$queryRaw<{ id: string; publisher: string }[]>`
    SELECT p.id::text, p.publisher FROM products p
    WHERE p.publisher IN (${Prisma.join([...distance.keys()])})
      AND ${hardFilterSql(hard, ctx)}
    ORDER BY p.rating_count DESC, p.rating_avg DESC, p.id`;
  return byDistance(
    rows.map((row) => ({ id: row.id, distance: distance.get(row.publisher)! })),
    limit,
  );
}
