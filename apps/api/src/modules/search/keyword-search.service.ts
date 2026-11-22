import { Injectable } from "@nestjs/common";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { authorTypoDistance, isNameLike } from "./author-typo.js";
import { type HardFilterContext, hardFilterSql } from "./hard-filters.js";
import type { HardConstraints } from "./parse-query.js";
import { publisherDistance } from "./publisher-match.js";

export const FULL_TEXT_LIMIT = 50;
export const TITLE_LIMIT = 20;
export const AUTHOR_LIMIT = 20;
export const PUBLISHER_LIMIT = 20;
export const SERIES_LIMIT = 30;
/**
 * A series name found inside a longer query ("hunger games in german" is found the other
 * way round): only names of this many characters, so a short one ("Made") needs the
 * query to be about it, not merely contain the word.
 */
const SERIES_IN_QUERY_MIN_LENGTH = 6;
/** Trigram pre-filter for author typos: loose, authorTypoDistance() decides. */
const AUTHOR_CANDIDATE_SIMILARITY = 0.3;
/** "Typed the whole other title": see otherTitles(). */
const WHOLE_TITLE_SIMILARITY = 0.5;
/** Same for publisher names; publisherDistance() decides. */
const PUBLISHER_CANDIDATE_SIMILARITY = 0.3;

export interface KeywordHit {
  id: string;
  score: number;
}

/**
 * Words that carry no meaning on their own. The search_vector uses Postgres's 'simple'
 * config (no stop words, so English and German are treated alike), which means the query
 * has to drop them itself, or "in" and "der" would match every book.
 *
 * Both languages need a full list: the catalog's descriptions are mostly German, so a
 * German "seine" or "nach" left in the query matches half the catalog and pushes weak
 * hits into the top 10, while the English version of the same question doesn't
 * (`pnpm search:multilingual`). "Book" and "novel" say nothing about which book either.
 * "war" stays a stop word: as German "was" it is in nearly every description.
 */
const STOP_WORDS = new Set(
  [
    // English
    "a an the and or but of in on at to for with from by about into over set some any this that these those",
    "is are was be it its as has have had do does did will would can could not no all one more most very also",
    "than then there here just only out up so if he she we you they him her his their them our my me your",
    "who whom which what when where why how",
    // German
    "der die das den dem des ein eine einen einem einer und oder aber von vom zu zum zur mit für im am auf",
    "aus bei über um ist sind war es sein seine seinen seinem seiner ihr ihre ihren ihrem ihrer sich nicht",
    "kein keine auch als wie nach noch sehr wird werden wurde hat haben hatte er sie wir man wer was wo",
    "wann warum alle alles mehr nur schon dann doch wenn dass da bis durch gegen ohne unter",
    // Generic book words, both languages
    "book books novel novels buch bücher buches roman romane",
    // Publisher words: the publisher is in the tsvector, so "Goldmann Verlag" would
    // otherwise match every book whose publisher ends in "Verlag"
    "verlag verlage verlags verlagsgesellschaft publisher publishers publishing",
  ]
    .join(" ")
    .split(" "),
);

/**
 * Free text → a tsquery string: meaningful words, OR-ed, each as a prefix
 * ("krimi:*" matches "krimis"). Only letters and digits survive, so the result is safe
 * to hand to to_tsquery(). Null when nothing is left to search for.
 */
export function toPrefixTsQuery(text: string): string | null {
  const unique = [...new Set(meaningfulWords(text))];
  return unique.length > 0 ? unique.map((w) => `${w}:*`).join(" | ") : null;
}

/** Lowercased words of 2+ letters or digits that aren't stop words. */
export function meaningfulWords(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (w) => w.length >= 2 && !STOP_WORDS.has(w),
  );
}

/**
 * The keyword half of hybrid search (CHECKLIST 12.3), on the same hard filters as the
 * vector half:
 *
 * - full text: `ts_rank` on products.search_vector (title + author names weight A,
 *   subjects B, description C, publisher D), so "Murakami" or "Winter" score where
 *   they appear.
 * - title trigrams: pg_trgm word similarity, for titles typed with a typo ("Hobit",
 *   "Nam der Rose") that full text can't match.
 * - other titles: the work's original title and its other editions' titles, so "Project
 *   Hail Mary" also finds *Der Astronaut* (when the filters leave only that one).
 * - author names: a bare, misspelt name ("Tolkein") → that author's books.
 * - publisher: a bare publisher name ("Diogenes", "dtv") → that publisher's books.
 * - series: a series name ("Hunger Games", "Robert Langdon") → its books in order.
 *
 * The lists are ranked separately and merged later by rank fusion.
 */
@Injectable()
export class KeywordSearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(text: string, hard: HardConstraints, ctx: HardFilterContext = {}) {
    const [fullText, title, otherTitles, author, publisher, series] = await Promise.all([
      this.fullText(text, hard, ctx),
      this.titleTrigram(text, hard, ctx),
      this.otherTitles(text, hard, ctx),
      this.authorTypo(text, hard, ctx),
      this.publisher(text, hard, ctx),
      this.series(text, hard, ctx),
    ]);
    return { fullText, title, ...otherTitles, author, publisher, series };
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

  /**
   * ★ Original and translated titles (CHECKLIST 25.3): an edition whose **own** title
   * doesn't match, but its work's original title (`Work.title`, "The Lion, the Witch and
   * the Wardrobe" for *Der König von Narnia*) or another edition's title does. Two lists,
   * each edition in at most one (the original title wins a tie), so "why this result"
   * can say which:
   *
   * - `originalTitle`: the match is the work's title.
   * - `translatedTitle`: the match is the title of another edition of the work.
   * - `wholeOtherTitle`: either one, when the query is most of that title (trigram
   *   similarity ≥ 0.5, not just a word of it). A second vote, as an own title gets one
   *   from title trigrams and one from full text: with a single vote *Der Astronaut* came
   *   4th for "Project Hail Mary auf Deutsch". "house" doesn't get it from *Little
   *   House in the Big Woods*.
   *
   * Only for works with no edition matching by its own title within the same filters:
   * "Der Astronaut" finds the German edition, and the English one only when a filter
   * ("auf Englisch") leaves out the German. Otherwise the English edition, cheaper, would
   * be the one shown for a German title. Titles equal to the edition's own are skipped.
   */
  async otherTitles(
    text: string,
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = TITLE_LIMIT,
  ): Promise<{
    originalTitle: KeywordHit[];
    translatedTitle: KeywordHit[];
    wholeOtherTitle: KeywordHit[];
  }> {
    const needle = text.trim();
    if (needle.length < 3) return { originalTitle: [], translatedTitle: [], wholeOtherTitle: [] };
    const rows = await this.prisma.$queryRaw<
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

  /**
   * ★ Books from the publisher a short query names (CHECKLIST 25.3), most rated first:
   * "Diogenes", "dtv", "Kiepenheuer & Witsch", "Diogens". Publishers (a scan of the
   * distinct names of active books) are pre-filtered by trigram, then confirmed word by
   * word with publisherDistance(). Full text finds the rest: the publisher is also in the
   * tsvector, at the lowest weight.
   */
  async publisher(
    text: string,
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = PUBLISHER_LIMIT,
  ): Promise<KeywordHit[]> {
    const needle = meaningfulWords(text).join(" ");
    if (!needle) return [];
    const candidates = await this.prisma.$queryRaw<{ publisher: string }[]>`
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
    const rows = await this.prisma.$queryRaw<{ id: string; publisher: string }[]>`
      SELECT p.id::text, p.publisher FROM products p
      WHERE p.publisher IN (${Prisma.join([...distance.keys()])})
        AND ${hardFilterSql(hard, ctx)}
      ORDER BY p.rating_count DESC, p.rating_avg DESC, p.id`;
    return rows
      .map((row) => ({ id: row.id, distance: distance.get(row.publisher)! }))
      .sort((a, b) => a.distance - b.distance) // stable: keeps the rating order within
      .slice(0, limit)
      .map((row) => ({ id: row.id, score: 1 / (1 + row.distance) }));
  }

  /**
   * ★ The books of the series a query names (CHECKLIST 25.3): "hunger games" finds
   * *Catching Fire* and *Die Tribute von Panem*, whose titles don't say so; "Robert
   * Langdon" finds Dan Brown. pg_trgm word similarity either way round: the query inside
   * the name ("narnia", "Hunger Gams") or a name of 6+ characters inside the query. Best
   * matching series first, then in series order, then most rated.
   *
   * Series names are in English (prisma/seed/series.ts); "Die Tribute von Panem" finds
   * its German title through title search instead.
   */
  async series(
    text: string,
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = SERIES_LIMIT,
  ): Promise<KeywordHit[]> {
    const needle = text.trim();
    if (needle.length < 3) return [];
    const rows = await this.prisma.$queryRaw<{ id: string; score: number }[]>`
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
    return rows.map((row) => ({ id: row.id, score: Number(row.score) }));
  }

  /**
   * Books by the author a short query names, typos allowed ("Tolkein", "Murakmi"): the
   * closest names first, each author's most-rated books first. Authors are pre-filtered
   * by trigram word similarity (a scan of the small authors table), then confirmed word by
   * word with authorTypoDistance(). Queries longer than a name skip the database.
   */
  async authorTypo(
    text: string,
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = AUTHOR_LIMIT,
  ): Promise<KeywordHit[]> {
    const needle = text.trim();
    if (!isNameLike(needle)) return [];
    const candidates = await this.prisma.$queryRaw<{ id: string; name: string }[]>`
      SELECT a.id::text, a.name FROM authors a
      WHERE word_similarity(${needle}, a.name) >= ${AUTHOR_CANDIDATE_SIMILARITY}
      ORDER BY word_similarity(${needle}, a.name) DESC, a.id
      LIMIT 10`;
    const authors = candidates
      .map((a) => ({ id: a.id, distance: authorTypoDistance(needle, a.name) }))
      .filter((a): a is { id: string; distance: number } => a.distance !== null)
      .sort((a, b) => a.distance - b.distance);
    if (authors.length === 0) return [];
    // Closest name first, then each author's most-rated books. A book by two matched
    // authors comes twice; rank fusion counts it once.
    const rows = await this.prisma.$queryRaw<{ id: string; authorId: string }[]>`
      SELECT p.id::text, pa.author_id::text AS "authorId"
      FROM products p JOIN product_authors pa ON pa.product_id = p.id
      WHERE pa.author_id IN (${Prisma.join(authors.map((a) => Prisma.sql`${a.id}::uuid`))})
        AND ${hardFilterSql(hard, ctx)}
      ORDER BY p.rating_count DESC, p.rating_avg DESC, p.id`;
    const distance = new Map(authors.map((a) => [a.id, a.distance]));
    return rows
      .map((row) => ({ id: row.id, distance: distance.get(row.authorId)! }))
      .sort((a, b) => a.distance - b.distance) // stable: keeps the rating order within
      .slice(0, limit)
      .map((row) => ({ id: row.id, score: 1 / (1 + row.distance) }));
  }
}
