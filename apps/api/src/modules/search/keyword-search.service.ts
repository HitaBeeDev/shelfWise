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
 * Minimum length for a series name found inside a longer query, so a short name ("Made")
 * needs the query to be about it, not merely contain the word.
 */
const SERIES_IN_QUERY_MIN_LENGTH = 6;
/** Trigram pre-filter for author typos: loose, authorTypoDistance() decides. */
const AUTHOR_CANDIDATE_SIMILARITY = 0.3;
const WHOLE_TITLE_SIMILARITY = 0.5;
/** Same for publisher names; publisherDistance() decides. */
const PUBLISHER_CANDIDATE_SIMILARITY = 0.3;

export interface KeywordHit {
  id: string;
  score: number;
}

/**
 * search_vector uses Postgres's 'simple' config (no stop words, so English and German are
 * treated alike), so the query drops them itself. Both languages need full lists: most
 * descriptions are German, so a stray "seine" matches half the catalog
 * (`pnpm search:multilingual`). "war" stays: as German "was" it's in nearly every description.
 */
const STOP_WORDS = new Set(
  [
    "a an the and or but of in on at to for with from by about into over set some any this that these those",
    "is are was be it its as has have had do does did will would can could not no all one more most very also",
    "than then there here just only out up so if he she we you they him her his their them our my me your",
    "who whom which what when where why how",
    "der die das den dem des ein eine einen einem einer und oder aber von vom zu zum zur mit für im am auf",
    "aus bei über um ist sind war es sein seine seinen seinem seiner ihr ihre ihren ihrem ihrer sich nicht",
    "kein keine auch als wie nach noch sehr wird werden wurde hat haben hatte er sie wir man wer was wo",
    "wann warum alle alles mehr nur schon dann doch wenn dass da bis durch gegen ohne unter",
    "book books novel novels buch bücher buches roman romane",
    // The publisher is in the tsvector, so "Goldmann Verlag" would otherwise match every
    // book whose publisher ends in "Verlag".
    "verlag verlage verlags verlagsgesellschaft publisher publishers publishing",
  ]
    .join(" ")
    .split(" "),
);

/**
 * OR-ed prefix terms ("krimi:*" matches "krimis"). Only letters and digits survive, so the
 * result is safe to pass to to_tsquery().
 */
export function toPrefixTsQuery(text: string): string | null {
  const unique = [...new Set(meaningfulWords(text))];
  return unique.length > 0 ? unique.map((w) => `${w}:*`).join(" | ") : null;
}

export function meaningfulWords(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (w) => w.length >= 2 && !STOP_WORDS.has(w),
  );
}

/**
 * The keyword half of hybrid search: several independent ranked lists over the same hard
 * filters (full text, title trigrams for typos, other titles, misspelt author names,
 * publishers, series), merged later by rank fusion.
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
   * A short query naming a publisher, typos allowed ("Diogens"): pre-filtered by trigram,
   * confirmed word by word with publisherDistance().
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
      .sort((a, b) => a.distance - b.distance) // stable, keeping the rating order within
      .slice(0, limit)
      .map((row) => ({ id: row.id, score: 1 / (1 + row.distance) }));
  }

  /**
   * Finds volumes whose titles don't name the series ("hunger games" → *Catching Fire*).
   * Matches either way round: the query inside the name, or a name of 6+ characters inside
   * the query. Series names are English; German series titles are found by title search.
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
   * A short query naming an author, typos allowed ("Tolkein"). Pre-filtered by trigram,
   * confirmed with authorTypoDistance(). Queries longer than a name skip the database.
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
    // A book by two matched authors comes twice; rank fusion counts it once.
    const rows = await this.prisma.$queryRaw<{ id: string; authorId: string }[]>`
      SELECT p.id::text, pa.author_id::text AS "authorId"
      FROM products p JOIN product_authors pa ON pa.product_id = p.id
      WHERE pa.author_id IN (${Prisma.join(authors.map((a) => Prisma.sql`${a.id}::uuid`))})
        AND ${hardFilterSql(hard, ctx)}
      ORDER BY p.rating_count DESC, p.rating_avg DESC, p.id`;
    const distance = new Map(authors.map((a) => [a.id, a.distance]));
    return rows
      .map((row) => ({ id: row.id, distance: distance.get(row.authorId)! }))
      .sort((a, b) => a.distance - b.distance) // stable, keeping the rating order within
      .slice(0, limit)
      .map((row) => ({ id: row.id, score: 1 / (1 + row.distance) }));
  }
}
