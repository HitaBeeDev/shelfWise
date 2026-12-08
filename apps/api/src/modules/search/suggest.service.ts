import { Injectable } from "@nestjs/common";
import {
  cacheTags,
  contract,
  isbnFromQuery,
  type SearchSuggestResponse,
  suggestGenres,
} from "@shelfwise/shared";

import { ResponseCache, schemaFingerprint } from "../../cache/response-cache.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { GenresService } from "../genres/genres.service.js";
import { authorTypoDistance } from "./author-typo.js";

export const SUGGEST_BOOKS = 5;
export const SUGGEST_AUTHORS = 3;
/**
 * Measured: "hobit" (0.63) and "harri poter" (0.56) pass; "murak" → "…to Murder" (0.5)
 * doesn't. At least 4 letters must be typed.
 */
const TITLE_SIMILARITY = 0.55;
const TITLE_TYPO_MIN_LENGTH = 4;
const AUTHOR_CANDIDATE_SIMILARITY = 0.3;
export const SUGGEST_CACHE_TTL_SECONDS = 60;
const PREFIX = `suggest:v1:${schemaFingerprint(contract["search.suggest"].response)}:`;

export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

const fold = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");

export const TYPO_TIER = 2;

/**
 * Lower is better: 0 the name starts with the query, 1 a later word does, then 2 + edits
 * for a misspelt name. Ignores accents. Text in the middle of a word doesn't match ("der"
 * isn't "Wilder").
 */
export function authorTier(query: string, name: string): number | null {
  const q = fold(query.trim());
  const n = fold(name);
  if (n.startsWith(q)) return 0;
  const words = n.split(/[\s.-]+/).filter(Boolean);
  // From a later word on: "ruiz zaf" → "Carlos Ruiz Zafón".
  if (words.some((_, i) => i > 0 && words.slice(i).join(" ").startsWith(q))) return 1;
  const distance = authorTypoDistance(query, name);
  return distance === null ? null : TYPO_TIER + distance;
}

type Book = SearchSuggestResponse["books"][number];
type Author = SearchSuggestResponse["authors"][number];

/**
 * Fetched on every keystroke, so it uses only trigram indexes: no embedding, no parsing.
 * Matches start at word boundaries ("zz" isn't "Kinderkreuzzug"); a work's original title
 * counts as a title; one edition per work. Suggested authors fill the rest of the book
 * list, so a misspelt name ("Tolkein") still shows books. An ISBN shows only that edition.
 */
@Injectable()
export class SuggestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: ResponseCache,
    private readonly genres: GenresService,
  ) {}

  async suggest(query: string): Promise<SearchSuggestResponse> {
    const q = query.trim().replace(/\s+/g, " ");
    const key = PREFIX + q.toLowerCase();
    const cached = await this.cache.get<SearchSuggestResponse>(key);
    if (cached) return cached;

    const isbn = isbnFromQuery(q);
    if (isbn) {
      const book = await this.prisma.product.findFirst({
        where: { isbn, isActive: true },
        select: { id: true },
      });
      return { books: book ? await this.load([book.id]) : [], authors: [], genres: [] };
    }

    const [authors, tree] = await Promise.all([this.authors(q), this.genres.tree()]);
    const shown = authors.slice(0, SUGGEST_AUTHORS);
    const genres = tree.flatMap((parent) => [parent, ...parent.children]);
    const result: SearchSuggestResponse = {
      books: await this.books(
        q,
        shown.map((a) => a.id),
      ),
      authors: shown.map(({ id, slug, name }) => ({ id, slug, name })),
      genres: suggestGenres(q, genres).map(({ id, slug, name }) => ({ id, slug, name })),
    };
    await this.cache.set(key, result, {
      ttlSeconds: SUGGEST_CACHE_TTL_SECONDS,
      tags: [cacheTags.books, cacheTags.genres],
    });
    return result;
  }

  private async authors(q: string): Promise<(Author & { tier: number })[]> {
    const escaped = escapeLike(q);
    const [starts, wordStarts] = [`${escaped}%`, `%_${escaped}%`];
    const rows = await this.prisma.$queryRaw<(Author & { sim: number })[]>`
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

  private async books(q: string, authorIds: string[]): Promise<Book[]> {
    const escaped = escapeLike(q);
    const [starts, wordStarts] = [`${escaped}%`, `% ${escaped}%`];
    const typos = q.length >= TITLE_TYPO_MIN_LENGTH;
    const hits = await this.prisma.$queryRaw<{ id: string; workId: string }[]>`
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
      const seen = new Set(hits.map((h) => h.workId));
      const rank = new Map(authorIds.map((id, i) => [id, i]));
      const byAuthor = (
        await this.prisma.$queryRaw<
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
    return this.load(ids);
  }

  private async load(ids: string[]): Promise<Book[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        slug: true,
        title: true,
        authorNames: true,
        coverId: true,
        priceCents: true,
        genre: { select: { id: true, slug: true, name: true } },
        images: { where: { position: 0 }, orderBy: { id: "asc" }, take: 1, select: { url: true } },
      },
    });
    const byId = new Map(
      rows.map(({ images, ...row }) => [row.id, { ...row, coverUrl: images[0]?.url ?? null }]),
    );
    return ids.flatMap((id) => byId.get(id) ?? []);
  }
}
