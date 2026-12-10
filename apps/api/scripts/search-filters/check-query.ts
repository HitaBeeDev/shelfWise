import type { SearchRanker } from "../../src/modules/search/search-ranker.service.ts";
import type { PrismaService } from "../../src/prisma/prisma.service.ts";
import { fromDist } from "../support/eval-app.ts";

const { DEFAULT_PAGE_SIZE } = await import("@shelfwise/shared");
const { hardFilterSql } = await fromDist<typeof import("../../src/modules/search/hard-filters.ts")>(
  "modules/search/hard-filters.js",
);
export const { VECTOR_LIMIT } = await fromDist<
  typeof import("../../src/modules/search/vector-search.service.ts")
>("modules/search/vector-search.service.js");

export interface FilterRow {
  query: string;
  constraints: string[];
  matchingEditions: number;
  matchingWorks: number;
  returned: number;
  firstPage: number;
  expectedFirstPage: number;
  /** Matching works the search didn't return (only checked when all fit the limit). */
  missing: string[];
  /** Matching editions with no vector for the current model: invisible to the vector half. */
  withoutVector: number;
  exact: boolean;
  pass: boolean;
}

/**
 * Compares the hybrid ranking with the ground truth: every active, in-stock book that
 * passes the same hard filters, counted per work since search shows one edition per work.
 */
export async function checkQuery(
  ranker: SearchRanker,
  prisma: PrismaService,
  model: string,
  query: string,
): Promise<FilterRow> {
  const { ranked, hard, ctx } = await ranker.rankForEval(query, "hybrid");
  const constraints = [
    ...Object.entries(hard)
      .filter(([, v]) => v !== undefined)
      .map(([k]) => k),
    ...(ctx.authorId ? ["author"] : []),
  ];
  if (constraints.length < 2) {
    throw new Error(`"${query}" is not strict: parsed as ${JSON.stringify(constraints)}`);
  }
  const truth = await prisma.$queryRaw<
    { id: string; workId: string; title: string; hasVector: boolean }[]
  >`
    SELECT p.id::text, p.work_id::text AS "workId", p.title,
           EXISTS (SELECT 1 FROM product_embeddings e
                   WHERE e.product_id = p.id AND e.model = ${model}) AS "hasVector"
    FROM products p
    WHERE ${hardFilterSql(hard, ctx)}`;
  const matchingWorks = new Map(truth.map((t) => [t.workId, t.title]));
  const returnedWorks = new Set(ranked.map((r) => r.edition.workId));
  const extra = [...returnedWorks].filter((w) => !matchingWorks.has(w));
  if (extra.length > 0) throw new Error(`"${query}" returned works outside its filters`);

  const exact = truth.length <= VECTOR_LIMIT;
  const missing = exact
    ? [...matchingWorks].filter(([w]) => !returnedWorks.has(w)).map(([, title]) => title)
    : [];
  const firstPage = Math.min(ranked.length, DEFAULT_PAGE_SIZE);
  const expectedFirstPage = Math.min(matchingWorks.size, DEFAULT_PAGE_SIZE);
  return {
    query,
    constraints,
    matchingEditions: truth.length,
    matchingWorks: matchingWorks.size,
    returned: ranked.length,
    firstPage,
    expectedFirstPage,
    missing,
    withoutVector: truth.filter((t) => !t.hasVector).length,
    exact,
    pass:
      firstPage === expectedFirstPage &&
      (!exact || (missing.length === 0 && ranked.length === matchingWorks.size)),
  };
}
