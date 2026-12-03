import { randomUUID } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";
import {
  type AuthorRef,
  type GenreRef,
  isbnFromQuery,
  type ParsedQuery,
  type ProductSummary,
  RELATED_GENRES_MAX,
  type SearchChip,
  type SearchConstraint,
  type SearchQuery,
  type SearchResponse,
  type SearchResultItem,
  suggestGenres,
} from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { GenresService } from "../genres/genres.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { SearchEditionsService } from "./editions.service.js";
import { relaxForFallback } from "./fallback.js";
import { groupByWork } from "./group-by-work.js";
import { type HardFilterContext, hardViolations } from "./hard-filters.js";
import { KeywordSearchService } from "./keyword-search.service.js";
import { LiveCandidatesService } from "./live-candidates.js";
import { parseQuery, type QueryParse, withoutIgnored } from "./parse-query.js";
import { PopularBooksService } from "./popular-books.service.js";
import { type LikeBook, QueryVectorService } from "./query-vector.service.js";
import { reciprocalRankFusion } from "./rank-fusion.js";
import {
  hasParsedIntent,
  keepVectorHits,
  MAX_UNSUPPORTED_VECTOR_DISTANCE,
} from "./relevance-floor.js";
import { rerank, type RerankedResult } from "./rerank.js";
import { type CachedSearch, SearchCache, searchCacheKey } from "./search-cache.js";
import { SearchLogService } from "./search-log.service.js";
import { correctQuery } from "./spelling.js";
import { SpellingService } from "./spelling.service.js";
import { VectorSearchService } from "./vector-search.service.js";

/** Candidates for a filters-only query ("Krimi unter 12 Euro"): ranked by popularity. */
const FILTER_ONLY_LIMIT = 100;

const NO_KEYWORD_HITS = {
  fullText: [],
  title: [],
  originalTitle: [],
  translatedTitle: [],
  wholeOtherTitle: [],
  author: [],
  publisher: [],
  series: [],
};

/** Which candidate lists feed fusion: the eval compares each half with the hybrid. */
export type SearchMode = "keyword" | "vector" | "hybrid";
const MAX_REASONS = 4;
/** "like X": at most this many of X's author's other books get a vote. */
const LIKE_AUTHOR_LIMIT = 10;
/** Books whose genres count towards "related genres" on the zero-result page. */
const RELATED_GENRE_BOOKS = 10;
/** Of those books, a genre needs this many to count as related: one stray book isn't. */
const RELATED_GENRE_MIN_BOOKS = 2;

/**
 * ★ `GET /search` (CHECKLIST 12.3): the whole pipeline, in order.
 *
 * 1. parseQuery() → hard constraints, soft wishes, "by X", "like X", the semantic text;
 *    chips the user removed (`ignore`) are dropped.
 * 2. "by X" → an author by pg_trgm (typo-tolerant); "like X" → a book and its vector.
 * 3. In parallel, on the same hard filters: vector search, full text, title trigrams,
 *    original and translated titles, author names with typos ("Tolkein"), publishers,
 *    series.
 *    A query with no text (only filters) ranks the matching books by popularity instead.
 * 4. Reciprocal Rank Fusion → one edition per work → small rerank boosts.
 * 5. A last guard drops anything that breaks a hard constraint (none should).
 * 6. Nothing found → popular books in budget, never relaxing price, pages, language
 *    or author; "Did you mean …?" when a spelling fix finds books; related genres.
 */
@Injectable()
export class SearchService {
  private readonly log = new Logger("Search");

  constructor(
    private readonly prisma: PrismaService,
    private readonly queryVectors: QueryVectorService,
    private readonly vectors: VectorSearchService,
    private readonly keywords: KeywordSearchService,
    private readonly editions: SearchEditionsService,
    private readonly popular: PopularBooksService,
    private readonly cache: SearchCache,
    private readonly searchLog: SearchLogService,
    private readonly spelling: SpellingService,
    private readonly genres: GenresService,
    private readonly candidates: LiveCandidatesService,
  ) {}

  /**
   * Cached by meaning for SEARCH_CACHE_TTL_SECONDS (search-cache.ts). The `searchId` is
   * never cached: every request gets its own, so click tracking stays per search.
   */
  async search(query: SearchQuery): Promise<SearchResponse> {
    const started = performance.now();
    const isbn = isbnFromQuery(query.q);
    if (isbn) {
      // One indexed lookup: no parsing, embedding or cache. Logged like any search, so
      // ISBNs the shop doesn't have show up in the search insights.
      const response = { searchId: randomUUID(), ...(await this.byIsbn(query, isbn)) };
      await this.searchLog.record(response, performance.now() - started);
      return response;
    }
    const parse = withoutIgnored(parseQuery(query.q), query.ignore);
    const key = searchCacheKey(parse, query);
    const cached = await this.cache.get(key);
    let response: SearchResponse;
    if (cached) {
      // Another wording of the same search: echo what this request typed.
      response = { searchId: randomUUID(), ...cached, query: query.q };
    } else {
      const result = await this.compute(query, parse);
      await this.cache.set(key, result);
      response = { searchId: randomUUID(), ...result };
    }
    // Every search is logged, cache hits too: they are searches people made.
    await this.searchLog.record(response, performance.now() - started);
    return response;
  }

  /**
   * ★ A query that is an ISBN (CHECKLIST 25.3): exactly that edition, or nothing (no
   * fallback shelf: the reader wants one particular book). The website jumps straight
   * to the book page when there is a result.
   */
  private async byIsbn(query: SearchQuery, isbn: string): Promise<CachedSearch> {
    const find = () =>
      this.prisma.product.findFirst({ where: { isbn, isActive: true }, select: summarySelect });
    let row = await find();
    // ★ Not in the shop yet: Open Library's edition, saved as a shop book (D11).
    if (!row && (await this.candidates.byIsbn(isbn))) row = await find();
    const items: SearchResultItem[] =
      row && query.page === 1
        ? [{ ...toSummary(row), matchReasons: [`ISBN ${isbn}`], alsoAvailableIn: [] }]
        : [];
    const total = row ? 1 : 0;
    return {
      query: query.q,
      interpreted: {
        parsed: toParsedQuery(parseQuery(""), null, null),
        chips: [],
        likeBook: null,
        author: null,
      },
      items,
      pageInfo: { page: query.page, limit: query.limit, totalItems: total, totalPages: total },
      fallback: null,
    };
  }

  /** Author, vectors, ranking and guard: everything but paging and the response. */
  private async run(parse: QueryParse) {
    const author = parse.authorText ? await this.resolveAuthor(parse.authorText) : null;
    const { vector, likeBook, excludeWorkIds } = await this.queryVectors.build(parse);
    const ctx: HardFilterContext = { authorId: author?.id ?? null, excludeWorkIds };
    const ranked = await this.rank(parse, vector, ctx, "hybrid", likeBook);
    const results = await this.guard(ranked, parse, ctx);
    return { author, vector, likeBook, ctx, results };
  }

  private async compute(query: SearchQuery, parse: QueryParse): Promise<CachedSearch> {
    // ★ Open Library's candidates for this search join the shop's books before ranking
    // (live-candidates.ts). Only on a cache miss, so a repeated search asks nothing.
    await this.candidates.gather(parse);
    const { author, vector, likeBook, ctx, results } = await this.run(parse);

    const start = (query.page - 1) * query.limit;
    const page = results.slice(start, start + query.limit);
    const [summaries, series] = await Promise.all([
      this.summaries(page.map((r) => r.edition.id)),
      this.seriesOf(page.filter((r) => r.ranks.series).map((r) => r.edition.id)),
    ]);
    const items = page.flatMap((result): SearchResultItem[] => {
      const summary = summaries.get(result.edition.id);
      if (!summary) return [];
      return [
        {
          ...summary,
          matchReasons: matchReasons(result, parse, likeBook, series.get(result.edition.id)),
          alsoAvailableIn: result.alsoAvailableIn,
        },
      ];
    });

    const fallback = results.length === 0 ? await this.fallback(query, parse, ctx, vector) : null;
    return {
      query: query.q,
      interpreted: {
        parsed: toParsedQuery(parse, author, likeBook),
        chips: chipsFor(parse, author, likeBook),
        likeBook: likeBook
          ? {
              id: likeBook.id,
              slug: likeBook.slug,
              title: likeBook.title,
              authorNames: likeBook.authorNames,
            }
          : null,
        author,
      },
      items,
      pageInfo: {
        page: query.page,
        limit: query.limit,
        totalItems: results.length,
        totalPages: Math.ceil(results.length / query.limit),
      },
      fallback,
    };
  }

  /**
   * For `pnpm search:eval` (scripts/search-eval.ts): the full ranked list for one query in
   * one mode, past the hard-constraint guard, without cache, search log or paging. Every
   * mode shares parsing, filters, grouping and rerank; only the candidate lists differ.
   */
  async rankForEval(q: string, mode: SearchMode) {
    const parse = parseQuery(q);
    const author = parse.authorText ? await this.resolveAuthor(parse.authorText) : null;
    const { vector, likeBook, excludeWorkIds } = await this.queryVectors.build(parse);
    const ctx: HardFilterContext = { authorId: author?.id ?? null, excludeWorkIds };
    const ranked = await this.guard(
      await this.rank(parse, vector, ctx, mode, likeBook),
      parse,
      ctx,
    );
    return { ranked, hard: parse.hard, ctx };
  }

  /** "Murakmi" → Haruki Murakami: word similarity on authors_name_trgm_idx. */
  async resolveAuthor(text: string): Promise<AuthorRef | null> {
    const rows = await this.prisma.$queryRaw<AuthorRef[]>`
      SELECT a.id::text, a.slug, a.name
      FROM authors a
      WHERE ${text} <% a.name
      ORDER BY word_similarity(${text}, a.name) DESC, a.id
      LIMIT 1`;
    return rows[0] ?? null;
  }

  private async rank(
    parse: QueryParse,
    vector: number[] | null,
    ctx: HardFilterContext,
    mode: SearchMode = "hybrid",
    likeBook: LikeBook | null = null,
  ): Promise<RerankedResult[]> {
    // Unresolved "like X" words still count as keywords ("like Agatha Christie").
    const text = [
      parse.semanticText,
      parse.likeText && !ctx.excludeWorkIds?.length ? parse.likeText : "",
    ]
      .filter(Boolean)
      .join(" ");
    let lists: Record<string, { id: string }[]>;
    if (!vector && !text) {
      const ids = await this.popular.popular(parse.hard, ctx, FILTER_ONLY_LIMIT);
      lists = { popular: ids.map((id) => ({ id })) };
    } else {
      const useVector = mode !== "keyword" && vector;
      const useKeywords = mode !== "vector" && text;
      // "like X": the vector alone misses what X's readers come back for (the model puts
      // Circe 193rd next to The Song of Achilles), so X's author's other books get a
      // vote of their own, nearest first. A genre vote was tried and dropped: the
      // taxonomy files Gone Girl under mystery and its read-alikes under thriller
      // (docs/SEARCH.md, "Books like X").
      const like = useVector && likeBook?.authorId && !ctx.authorId ? likeBook : null;
      const [vectorHits, keywordHits, likeAuthor] = await Promise.all([
        useVector ? this.vectors.search(vector, parse.hard, ctx) : Promise.resolve([]),
        useKeywords
          ? this.keywords.search(text, parse.hard, ctx)
          : Promise.resolve(NO_KEYWORD_HITS),
        like
          ? this.vectors.search(
              vector!,
              parse.hard,
              { ...ctx, authorId: like.authorId },
              LIKE_AUTHOR_LIMIT,
            )
          : Promise.resolve([]),
      ]);
      lists = {
        // The floor is hybrid search's (what the shop serves); the eval's single-list
        // modes measure each half as it is.
        vector:
          mode !== "hybrid" ||
          keepVectorHits(vectorHits, {
            keywords: Object.values(keywordHits).some((list) => list.length > 0),
            parsed: hasParsedIntent(parse) || Boolean(ctx.authorId) || Boolean(likeBook),
          })
            ? vectorHits
            : [],
        ...keywordHits,
        likeAuthor,
      };
    }
    const fused = reciprocalRankFusion(lists);
    const { matched, editionsByWork } = await this.editions.load(fused.map((h) => h.id));
    return rerank(groupByWork(fused, matched, editionsByWork), parse.soft);
  }

  /** Last line of defence: every result is re-checked against the hard constraints. */
  private async guard(results: RerankedResult[], parse: QueryParse, ctx: HardFilterContext) {
    if (results.length === 0) return results;
    const rows = await this.prisma.product.findMany({
      where: { id: { in: results.map((r) => r.edition.id) } },
      select: {
        id: true,
        isActive: true,
        stock: true,
        priceCents: true,
        pages: true,
        language: true,
        publishedYear: true,
        format: true,
        workId: true,
        genre: { select: { slug: true, parent: { select: { slug: true } } } },
        authors: { select: { authorId: true } },
      },
    });
    const books = new Map(rows.map((row) => [row.id, row]));
    return results.filter((result) => {
      const row = books.get(result.edition.id);
      const violations = row
        ? hardViolations(
            {
              ...row,
              genreSlugs: [row.genre.slug, ...(row.genre.parent ? [row.genre.parent.slug] : [])],
              authorIds: row.authors.map((a) => a.authorId),
            },
            parse.hard,
            ctx,
          )
        : ["inactive" as const];
      if (violations.length > 0) {
        this.log.error(`Dropped ${result.edition.id}: breaks ${violations.join(", ")}`);
      }
      return violations.length === 0;
    });
  }

  private async fallback(
    query: SearchQuery,
    parse: QueryParse,
    ctx: HardFilterContext,
    vector: number[] | null,
  ) {
    const [{ relaxedSoftPreferences, productIds }, corrected] = await Promise.all([
      this.popular.zeroResultFallback(parse.hard, parse.soft, ctx),
      this.didYouMean(query, parse),
    ]);
    const [summaries, relatedGenres] = await Promise.all([
      this.summaries(productIds),
      this.relatedGenres(parse, ctx, vector, corrected),
    ]);
    return {
      relaxedSoftPreferences,
      suggestions: productIds.flatMap((id) => {
        const summary = summaries.get(id);
        return summary ? [summary] : [];
      }),
      didYouMean: corrected && corrected.productIds.length > 0 ? corrected.query : null,
      relatedGenres,
    };
  }

  /**
   * ★ "Did you mean …?" (CHECKLIST 25.3): the query with its misspelt free-text words
   * swapped for the nearest catalog words ("dystopain novel" → "dystopian novel"),
   * offered only when that search, with the same removed chips, finds books
   * (`productIds` empty otherwise; the corrected words still name genres).
   */
  private async didYouMean(query: SearchQuery, parse: QueryParse) {
    const freeText = [parse.semanticText, parse.likeText, parse.authorText].join(" ");
    const corrected = correctQuery(query.q, freeText, await this.spelling.vocabulary());
    if (!corrected) return null;
    const cparse = withoutIgnored(parseQuery(corrected), query.ignore);
    const { results } = await this.run(cparse);
    return {
      query: corrected,
      semanticText: cparse.semanticText,
      genre: cparse.hard.genre,
      productIds: results.slice(0, RELATED_GENRE_BOOKS).map((r) => r.edition.id),
    };
  }

  /**
   * Genres to browse when nothing matched, best first, only ones with books: the genre
   * the query (or its spelling fix) asked for or names ("Krimi", "mystrey"), then
   * genres shared by at least two of the corrected search's top 10 books, then by at
   * least two of the 10 nearest books by meaning, and those only when the nearest is as
   * close as the relevance floor trusts (nonsense gets no made-up genres).
   */
  private async relatedGenres(
    parse: QueryParse,
    ctx: HardFilterContext,
    vector: number[] | null,
    corrected: {
      semanticText: string;
      genre: string | undefined;
      productIds: string[];
    } | null,
  ): Promise<GenreRef[]> {
    const [tree, nearest] = await Promise.all([
      this.genres.tree(),
      vector
        ? this.vectors.search(vector, relaxForFallback(parse.hard).hard, ctx, RELATED_GENRE_BOOKS)
        : Promise.resolve([]),
    ]);
    const all = tree.flatMap((parent) => [parent, ...parent.children]);
    const close =
      (nearest[0]?.distance ?? Infinity) <= MAX_UNSUPPORTED_VECTOR_DISTANCE
        ? nearest.map((hit) => hit.id)
        : [];
    const [fromCorrected, fromNearest] = await Promise.all([
      this.genresOf(corrected?.productIds ?? [], RELATED_GENRE_MIN_BOOKS),
      this.genresOf(close, RELATED_GENRE_MIN_BOOKS),
    ]);
    const asked = [parse.hard.genre, corrected?.genre];
    const ids = [
      ...all.filter((g) => asked.includes(g.slug)).map((g) => g.id),
      ...suggestGenres(corrected?.semanticText ?? parse.semanticText, all).map((g) => g.id),
      ...fromCorrected,
      ...fromNearest,
    ];
    const byId = new Map(all.filter((g) => g.bookCount > 0).map((g) => [g.id, g]));
    return [...new Set(ids)]
      .flatMap((id) => {
        const genre = byId.get(id);
        return genre ? [{ id: genre.id, slug: genre.slug, name: genre.name }] : [];
      })
      .slice(0, RELATED_GENRES_MAX);
  }

  /** The genres of these books with at least `min` of them, most common first. */
  private async genresOf(ids: string[], min = 1): Promise<string[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: { genreId: true },
    });
    const counts = new Map<string, number>();
    for (const { genreId } of rows) counts.set(genreId, (counts.get(genreId) ?? 0) + 1);
    return [...counts]
      .filter(([, count]) => count >= min)
      .sort(([, a], [, b]) => b - a)
      .map(([id]) => id);
  }

  /** "book 2 of The Hunger Games" for the editions found through their series. */
  private async seriesOf(ids: string[]): Promise<Map<string, SeriesRef>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        work: { select: { seriesPosition: true, series: { select: { name: true } } } },
      },
    });
    return new Map(
      rows.flatMap(({ id, work }) =>
        work.series && work.seriesPosition
          ? [[id, { name: work.series.name, position: work.seriesPosition }] as const]
          : [],
      ),
    );
  }

  private async summaries(ids: string[]): Promise<Map<string, ProductSummary>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: summarySelect,
    });
    return new Map(rows.map((row) => [row.id, toSummary(row)]));
  }
}

/** The contract's `parsed`: the hard filters with the resolved author's slug. */
export function toParsedQuery(
  parse: QueryParse,
  author: AuthorRef | null,
  likeBook: LikeBook | null,
): ParsedQuery {
  return {
    hard: { ...parse.hard, ...(author ? { author: author.slug } : {}) },
    soft: parse.soft,
    ...(likeBook ? { likeTitle: likeBook.title } : {}),
    semanticText: parse.semanticText,
  };
}

/** Chips in reading order: "Like: …" first, then the parsed constraints, then "By …". */
export function chipsFor(
  parse: QueryParse,
  author: AuthorRef | null,
  likeBook: LikeBook | null,
): SearchChip[] {
  return [
    ...(likeBook ? [{ constraint: "like" as const, label: `Like: ${likeBook.title}` }] : []),
    ...parse.chips,
    ...(author ? [{ constraint: "author" as const, label: `By ${author.name}` }] : []),
  ];
}

/** "Why this result": up to four short reasons, most telling first. */
const NOT_REASONS = new Set<SearchConstraint>(["like", "short", "gift"]);

/** The series a result was found through, and its number in it. */
export interface SeriesRef {
  name: string;
  position: number;
}

export function matchReasons(
  result: RerankedResult,
  parse: QueryParse,
  likeBook: LikeBook | null,
  series?: SeriesRef,
): string[] {
  const reasons: string[] = [];
  if (likeBook) reasons.push(`similar to ${likeBook.title}`);
  if (result.ranks.title) reasons.push("title match");
  else if (result.ranks.originalTitle) reasons.push("original title match");
  else if (result.ranks.translatedTitle) reasons.push("translated title match");
  else if (result.ranks.author) reasons.push("author match");
  else if (result.ranks.series && series) {
    reasons.push(`book ${series.position} of ${series.name}`);
  } else if (result.ranks.publisher) reasons.push("publisher match");
  else if (result.ranks.fullText && result.ranks.vector) reasons.push("matches your words");
  // Filters hold for every result, so their chips are reasons. Not the "like" chip
  // ("similar to …" says it) nor the soft preferences: those reorder, and "short read" /
  // "hardcover" below appear only on the books they fit.
  for (const chip of parse.chips) {
    if (!NOT_REASONS.has(chip.constraint)) reasons.push(chip.label.toLowerCase());
  }
  if (result.boosts.preferShort) reasons.push("short read");
  if (result.boosts.preferHardcover) reasons.push("hardcover");
  if ((result.boosts.rating ?? 0) > 0) reasons.push("well rated");
  return reasons.slice(0, MAX_REASONS);
}
