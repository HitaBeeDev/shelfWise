import type { SearchSuggestResponse } from "@shelfwise/shared";

import { escapeLike } from "../../../common/sql.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import { authorTier } from "./author-tier.js";

type Author = SearchSuggestResponse["authors"][number];

const AUTHOR_CANDIDATE_SIMILARITY = 0.3;

/** Authors with at least one active book, best tier first. */
export async function suggestedAuthors(
  db: Pick<PrismaService, "$queryRaw">,
  q: string,
): Promise<(Author & { tier: number })[]> {
  const escaped = escapeLike(q);
  const [starts, wordStarts] = [`${escaped}%`, `%_${escaped}%`];
  const rows = await db.$queryRaw<(Author & { sim: number })[]>`
    SELECT a.id::text, a.slug, a.name, word_similarity(${q}, a.name)::float8 AS sim
    FROM authors a
    WHERE (a.name ILIKE ${starts} OR a.name ILIKE ${wordStarts}
        OR word_similarity(${q}, a.name) >= ${AUTHOR_CANDIDATE_SIMILARITY})
      AND EXISTS (
        SELECT 1 FROM product_authors pa JOIN products p ON p.id = pa.product_id
        WHERE pa.author_id = a.id AND pa.role = 'AUTHOR' AND p.is_active
      )
    ORDER BY a.name ILIKE ${wordStarts} OR a.name ILIKE ${starts} DESC, sim DESC, a.id
    LIMIT 20`;
  return rows
    .map((row) => ({ id: row.id, slug: row.slug, name: row.name, sim: Number(row.sim) }))
    .map((row) => ({ ...row, tier: authorTier(q, row.name) }))
    .filter((row): row is typeof row & { tier: number } => row.tier !== null)
    .sort((a, b) => a.tier - b.tier || b.sim - a.sim || a.name.localeCompare(b.name))
    .map(({ id, slug, name, tier }) => ({ id, slug, name, tier }));
}
