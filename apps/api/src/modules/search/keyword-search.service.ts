import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { type HardFilterContext, hardFilterSql } from "./hard-filters.js";
import type { HardConstraints } from "./parse-query.js";

export const FULL_TEXT_LIMIT = 50;
export const TITLE_LIMIT = 20;

export interface KeywordHit {
  id: string;
  score: number;
}

/**
 * Words that carry no meaning on their own. The search_vector uses Postgres's 'simple'
 * config (no stop words, so English and German are treated alike), which means the query
 * has to drop them itself, or "in" and "der" would match every book.
 */
const STOP_WORDS = new Set(
  (
    "a an the and or but of in on at to for with from by about into over set some any this that these those is are was be it its as " +
    "der die das den dem des ein eine einen einem einer und oder aber von vom zu zum zur mit für im in am an auf aus bei über um ist sind war es"
  ).split(" "),
);

/**
 * Free text → a tsquery string: meaningful words, OR-ed, each as a prefix
 * ("krimi:*" matches "krimis"). Only letters and digits survive, so the result is safe
 * to hand to to_tsquery(). Null when nothing is left to search for.
 */
export function toPrefixTsQuery(text: string): string | null {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (w) => w.length >= 2 && !STOP_WORDS.has(w),
  );
  const unique = [...new Set(words)];
  return unique.length > 0 ? unique.map((w) => `${w}:*`).join(" | ") : null;
}

/**
 * The keyword half of hybrid search (CHECKLIST 12.3), on the same hard filters as the
 * vector half:
 *
 * - full text: `ts_rank` on products.search_vector (title + author names weight A,
 *   subjects B, description C), so "Murakami" or "Winter" score where they appear.
 * - title trigrams: pg_trgm word similarity, for titles typed with a typo ("Hobit",
 *   "Nam der Rose") that full text can't match.
 *
 * The two lists are ranked separately and merged later by rank fusion.
 */
@Injectable()
export class KeywordSearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(text: string, hard: HardConstraints, ctx: HardFilterContext = {}) {
    const [fullText, title] = await Promise.all([
      this.fullText(text, hard, ctx),
      this.titleTrigram(text, hard, ctx),
    ]);
    return { fullText, title };
  }

  async fullText(
    text: string,
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = FULL_TEXT_LIMIT,
  ): Promise<KeywordHit[]> {
    const tsquery = toPrefixTsQuery(text);
    if (!tsquery) return [];
    const rows = await this.prisma.$queryRaw<{ id: string; score: number }[]>`
      SELECT p.id::text, ts_rank(p.search_vector, q.query)::float8 AS score
      FROM products p, to_tsquery('simple', ${tsquery}) AS q(query)
      WHERE p.search_vector @@ q.query AND ${hardFilterSql(hard, ctx)}
      ORDER BY score DESC, p.id
      LIMIT ${limit}`;
    return rows.map((row) => ({ id: row.id, score: Number(row.score) }));
  }

  /** `<%`: word similarity ≥ 0.6, served by products_title_trgm_idx. */
  async titleTrigram(
    text: string,
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = TITLE_LIMIT,
  ): Promise<KeywordHit[]> {
    const needle = text.trim();
    if (needle.length < 3) return [];
    const rows = await this.prisma.$queryRaw<{ id: string; score: number }[]>`
      SELECT p.id::text, word_similarity(${needle}, p.title)::float8 AS score
      FROM products p
      WHERE ${needle} <% p.title AND ${hardFilterSql(hard, ctx)}
      ORDER BY score DESC, p.id
      LIMIT ${limit}`;
    return rows.map((row) => ({ id: row.id, score: Number(row.score) }));
  }
}
