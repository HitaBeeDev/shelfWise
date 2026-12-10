import type { PrismaService } from "../../src/prisma/prisma.service.ts";
import { fromDist } from "../support/eval-app.ts";

const { hardFilterSql } = await fromDist<typeof import("../../src/modules/search/hard-filters.ts")>(
  "modules/search/hard-filters.js",
);

export interface EvalQuery {
  id: string;
  query: string;
  lang: string;
  kinds: string[];
  expect: {
    priceMinCents?: number;
    priceMaxCents?: number;
    pagesMax?: number;
    language?: "en" | "de";
    publishedYearMin?: number;
    publishedYearMax?: number;
    genre?: string;
    author?: string;
  };
  relevant: Record<string, number>;
  exclude?: string[];
  note?: string;
}

/** The labelled author's id, or null when the query states none. */
export async function labelledAuthor(prisma: PrismaService, q: EvalQuery) {
  if (!q.expect.author) return null;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id::text FROM authors WHERE name = ${q.expect.author} LIMIT 1`;
  if (!rows[0]) throw new Error(`${q.id}: author "${q.expect.author}" is not in the catalog`);
  return rows[0].id;
}

/**
 * The relevant works a perfect search could return: those that satisfy the query's
 * labelled constraints (active and in stock included) and aren't excluded. Recall only
 * counts these, so obeying "under €12" is never punished.
 */
export async function reachableRelevant(
  prisma: PrismaService,
  q: EvalQuery,
  authorId: string | null,
): Promise<Record<string, number>> {
  const { author: _author, ...hard } = q.expect;
  const rows = await prisma.$queryRaw<{ key: string }[]>`
    SELECT DISTINCT w.open_library_key AS key
    FROM products p JOIN works w ON w.id = p.work_id
    WHERE ${hardFilterSql(hard, { authorId })}`;
  const allowed = new Set(rows.map((r) => r.key));
  const excluded = new Set(q.exclude ?? []);
  return Object.fromEntries(
    Object.entries(q.relevant).filter(([key]) => allowed.has(key) && !excluded.has(key)),
  );
}
