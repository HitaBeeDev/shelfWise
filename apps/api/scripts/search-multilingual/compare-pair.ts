import type { SearchRanker } from "../../src/modules/search/search-ranker.service.ts";
import type { PrismaService } from "../../src/prisma/prisma.service.ts";
import { fromDist } from "../support/eval-app.ts";

const { hardFilterSql } = await fromDist<typeof import("../../src/modules/search/hard-filters.ts")>(
  "modules/search/hard-filters.js",
);

export const K = 10;
/** Share of the smaller top 10 both versions must have in common. */
export const MIN_OVERLAP = 0.5;

export interface PairRow {
  en: string;
  de: string;
  filters: string;
  sameFilters: boolean;
  matchingWorks: number;
  enTop: string[];
  deTop: string[];
  shared: number;
  /** Size of the smaller top 10: what the overlap is measured against. */
  of: number;
  /** Expected shared works for two random top-10s from the matching books. */
  chance: number;
  pass: boolean;
}

/** Hard constraints in a stable form, to compare the two parses. */
const filtersOf = (hard: object) =>
  JSON.stringify(
    Object.entries(hard)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b)),
  );

/** Both versions' top 10, one result per work, and how much they share. */
export async function comparePair(
  ranker: SearchRanker,
  prisma: PrismaService,
  en: string,
  de: string,
): Promise<PairRow> {
  const a = await ranker.rankForEval(en, "hybrid");
  const b = await ranker.rankForEval(de, "hybrid");
  const top = (ranked: typeof a.ranked) =>
    ranked.slice(0, K).map((r) => ({ work: r.edition.workId, slug: r.edition.slug }));
  const enTop = top(a.ranked);
  const deTop = top(b.ranked);
  const deWorks = new Set(deTop.map((r) => r.work));
  const shared = enTop.filter((r) => deWorks.has(r.work)).length;
  const of = Math.min(enTop.length, deTop.length);
  const countRows = await prisma.$queryRaw<{ n: number }[]>`
    SELECT count(DISTINCT p.work_id)::int AS n FROM products p
    WHERE ${hardFilterSql(a.hard, a.ctx)}`;
  const matchingWorks = countRows[0]!.n;
  const sameFilters =
    filtersOf(a.hard) === filtersOf(b.hard) &&
    (a.ctx.authorId ?? null) === (b.ctx.authorId ?? null);
  return {
    en,
    de,
    filters: filtersOf(a.hard),
    sameFilters,
    matchingWorks,
    enTop: enTop.map((r) => r.slug),
    deTop: deTop.map((r) => r.slug),
    shared,
    of,
    chance: matchingWorks === 0 ? 0 : (enTop.length * deTop.length) / matchingWorks,
    pass: sameFilters && of > 0 && shared >= Math.ceil(of * MIN_OVERLAP),
  };
}
