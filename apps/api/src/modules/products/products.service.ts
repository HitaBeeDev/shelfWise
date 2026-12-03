import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  AGE_RANGES,
  type AgeRange,
  awardsSchema,
  BESTSELLER_WINDOW_DAYS,
  type BookDetail,
  bookDetailSchema,
  type BookListQuery,
  type BookListResponse,
  cacheTags,
  type CatalogFacets,
  type Paginated,
  type ProductSummary,
  type SimilarBooksResponse,
  SPECIAL_EDITION_FEATURES,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import { findPage } from "../../common/pagination.js";
import { EmbeddingService } from "../../embeddings/embedding.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { ProviderBook } from "../open-library/book-provider.js";
import { LiveCatalogService } from "../open-library/live-catalog.service.js";
import { OpenLibraryUnavailableError } from "../open-library/open-library.client.js";
import { OpenLibraryProvider } from "../open-library/open-library.provider.js";
import { OpenLibraryBusyError } from "../open-library/rate-limit.js";
import { isMemorySort, type MemorySort, SOLD_STATUSES, sortIds } from "./catalog-sort.js";
import { editionDetailsSelect, toEditionDetails } from "./edition-details.js";
import { type LivePlan, livePlanFor, MAX_LIVE_PAGES, shelfQuery } from "./live-list.js";
import { MIN_SIMILARITY } from "./personal-ranking.js";
import { summarySelect, toSummary } from "./product-summary.js";
import { readOnlineSelect, toReadOnline } from "./read-online.js";
import { bookSeriesInfo } from "./series-page.js";

/** How many "books like this" the book page shows. */
export const SIMILAR_LIMIT = 8;

// The book page: everything but the embedding and search vector. Other editions are
// fetched through the work so the page needs one query.
const detailSelect = {
  id: true,
  slug: true,
  isbn: true,
  workId: true,
  title: true,
  subtitle: true,
  description: true,
  format: true,
  pages: true,
  language: true,
  publishedYear: true,
  publisher: true,
  priceCents: true,
  stock: true,
  outOfPrint: true,
  tags: true,
  coverId: true,
  ...readOnlineSelect,
  ...editionDetailsSelect,
  authorNames: true,
  ratingAvg: true,
  ratingCount: true,
  createdAt: true,
  updatedAt: true,
  genre: { select: { id: true, slug: true, name: true } },
  images: { where: { position: 0 }, orderBy: { id: "asc" }, take: 1, select: { url: true } },
  authors: {
    orderBy: [{ position: "asc" }, { role: "asc" }],
    select: {
      role: true,
      position: true,
      author: { select: { id: true, slug: true, name: true } },
    },
  },
  work: {
    select: {
      id: true,
      title: true,
      openLibraryKey: true,
      firstPublishedYear: true,
      awards: true,
      // The series line on the book page (CHECKLIST 25.5): every work of its series with
      // its active editions, enough to name the volumes before and after.
      series: {
        select: {
          slug: true,
          name: true,
          works: {
            select: {
              id: true,
              title: true,
              seriesPosition: true,
              seriesReadingPosition: true,
              seriesCovers: true,
              editions: {
                where: { isActive: true },
                orderBy: { id: "asc" },
                select: { slug: true, language: true, stock: true },
              },
            },
          },
        },
      },
      editions: {
        where: { isActive: true },
        orderBy: [{ format: "asc" }, { language: "asc" }, { id: "asc" }],
        select: {
          id: true,
          slug: true,
          isbn: true,
          format: true,
          language: true,
          priceCents: true,
          stock: true,
          outOfPrint: true,
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

/** Sorts Postgres does in one ORDER BY; the rest are in catalog-sort.ts. */
const sorts: Record<
  Exclude<BookListQuery["sort"], MemorySort>,
  Prisma.ProductOrderByWithRelationInput
> = {
  // Catalog has no text query; match the mock's popularity fallback.
  relevance: { ratingCount: "desc" },
  price_asc: { priceCents: "asc" },
  price_desc: { priceCents: "desc" },
  newest: { publishedYear: "desc" },
  rating: { ratingAvg: "desc" },
  added: { createdAt: "desc" },
};

@Injectable()
export class ProductsService {
  private readonly log = new Logger("ProductsService");

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
    private readonly live: LiveCatalogService,
    private readonly provider: OpenLibraryProvider,
    private readonly cache: CacheInvalidationService,
  ) {}

  /**
   * `GET /books`. ★ Live first (docs/DECISIONS.md D11): when Open Library can answer the
   * request as asked (live-list.ts), the page is Open Library's, its books saved as shop
   * books as they're shown, the total its result count. Otherwise, or when Open Library
   * is busy or down, the books already in the shop answer, as before.
   */
  async list(query: BookListQuery): Promise<BookListResponse> {
    if (!this.live.enabled) return this.shopList(query, "live-off");
    const author = query.author
      ? await this.prisma.author.findUnique({
          where: { slug: query.author },
          select: { name: true },
        })
      : null;
    const plan = livePlanFor(query, author?.name);
    if (!plan) return this.shopList(query, "shop-data");
    try {
      return await this.liveList(query, plan);
    } catch (error) {
      if (error instanceof OpenLibraryUnavailableError || error instanceof OpenLibraryBusyError) {
        this.log.warn(`Catalog from the shop's own books: ${error.message}`);
        return this.shopList(query, "unavailable");
      }
      throw error;
    }
  }

  /**
   * One page from Open Library: its books saved as shop books, shown in its order (books
   * sold out in the demo stock left out, as everywhere in the catalog). Pages stop at
   * MAX_LIVE_PAGES; the count says how many works matched on Open Library.
   */
  private async liveList(query: BookListQuery, plan: LivePlan): Promise<BookListResponse> {
    let books: ProviderBook[];
    let matchingWorks: number | null;
    let availablePages: number;
    if (plan.kind === "mix") {
      const mix = await this.provider.discover(plan.base, plan.page, plan.perShelf);
      books = mix.books.slice(0, query.limit);
      matchingWorks = null;
      // A page exists while every shelf still has one.
      availablePages = Math.min(...mix.shelfTotals.map((t) => Math.ceil(t / plan.perShelf)));
    } else {
      const page = await this.provider.search(plan.query);
      books = page.books;
      matchingWorks = page.total;
      availablePages = Math.ceil(page.total / query.limit);
    }
    const totalPages = Math.min(availablePages, MAX_LIVE_PAGES);
    const browsableWorks = Math.min(totalPages * query.limit, matchingWorks ?? Infinity);

    const ids = (await this.live.save(books)).filter((id): id is string => id !== null);
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids }, isActive: true, stock: { gt: 0 } },
      select: summarySelect,
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return {
      items: ids.flatMap((id) => {
        const row = byId.get(id);
        return row ? [toSummary(row)] : [];
      }),
      pageInfo: { page: query.page, limit: query.limit, totalItems: browsableWorks, totalPages },
      catalog: { source: "open-library", matchingWorks, browsableWorks },
    };
  }

  /** The books already in the shop answer, and the page says why (catalog.source). */
  private async shopList(
    query: BookListQuery,
    reason: "shop-data" | "unavailable" | "live-off",
  ): Promise<BookListResponse> {
    const page = await this.localList(withShelf(query));
    return { ...page, catalog: { source: "shop", reason } };
  }

  private localList(query: BookListQuery): Promise<Paginated<ProductSummary>> {
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      ...(query.inStock !== false && { stock: { gt: 0 } }),
      ...(query.genre && {
        genre: { OR: [{ slug: query.genre }, { parent: { slug: query.genre } }] },
      }),
      ...(query.author && { authors: { some: { author: { slug: query.author } } } }),
      priceCents: { gte: query.priceMinCents, lte: query.priceMaxCents },
      pages: { gte: query.pagesMin, lte: query.pagesMax },
      publishedYear: { gte: query.publishedAfter, lte: query.publishedBefore },
      format: query.format,
      language: query.language,
      ...(query.tag && { tags: { has: query.tag } }),
      ratingAvg: { gte: query.ratingMin },
      // Awards live on the work (every edition shows them); a nomination isn't a win.
      ...(query.awardWinner && { work: { awards: { array_contains: [{ result: "won" }] } } }),
      // CHECKLIST 25.4.
      ...(query.publisher && { publisher: { equals: query.publisher, mode: "insensitive" } }),
      ...(query.age && ageWhere(query.age)),
      ...(query.edition && {
        editionFeatures:
          query.edition === "signed"
            ? { has: "signed" }
            : { hasSome: [...SPECIAL_EDITION_FEATURES] },
      }),
    };
    return findPage(query, {
      count: () => this.prisma.product.count({ where }),
      fetch: async (window) => {
        const sort = query.sort;
        if (!isMemorySort(sort)) {
          const rows = await this.prisma.product.findMany({
            where,
            select: summarySelect,
            orderBy: [sorts[sort], { id: "asc" }],
            ...window,
          });
          return rows.map(toSummary);
        }
        const ids = (await this.sortedIds(where, sort)).slice(
          window.skip,
          window.skip + window.take,
        );
        const rows = await this.prisma.product.findMany({
          where: { id: { in: ids } },
          select: summarySelect,
        });
        const byId = new Map(rows.map((row) => [row.id, row]));
        return ids.flatMap((id) => {
          const row = byId.get(id);
          return row ? [toSummary(row)] : [];
        });
      },
    });
  }

  /** Every matching id in a bestselling / title / author order (catalog-sort.ts). */
  private async sortedIds(
    where: Prisma.ProductWhereInput,
    sort: MemorySort,
    now = new Date(),
  ): Promise<string[]> {
    const rows = await this.prisma.product.findMany({
      where,
      select: {
        id: true,
        title: true,
        ratingCount: true,
        authors: {
          where: { role: "AUTHOR" },
          orderBy: { position: "asc" },
          take: 1,
          select: { author: { select: { name: true } } },
        },
      },
    });
    const sold = new Map<string, number>();
    if (sort === "bestselling" && rows.length > 0) {
      const since = new Date(now.getTime() - BESTSELLER_WINDOW_DAYS * 86_400_000);
      const sums = await this.prisma.orderItem.groupBy({
        by: ["productId"],
        where: {
          productId: { in: rows.map((row) => row.id) },
          order: { status: { in: SOLD_STATUSES }, createdAt: { gte: since } },
        },
        _sum: { quantity: true },
      });
      for (const sum of sums) {
        if (sum.productId) sold.set(sum.productId, sum._sum.quantity ?? 0);
      }
    }
    return sortIds(
      rows.map((row) => ({
        id: row.id,
        title: row.title,
        ratingCount: row.ratingCount,
        firstAuthor: row.authors[0]?.author.name ?? null,
        sold: sold.get(row.id) ?? 0,
      })),
      sort,
    );
  }

  /**
   * ★ The catalog sidebar's publisher and author lists (CHECKLIST 25.4): in-stock books in
   * the genre (or its sub-genres) when given, A–Z with how many books each. Counts are
   * editions, the same thing the catalog lists; authors, not translators.
   */
  async facets(genre?: string): Promise<CatalogFacets> {
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      stock: { gt: 0 },
      ...(genre && { genre: { OR: [{ slug: genre }, { parent: { slug: genre } }] } }),
    };
    const [publishers, authorCounts] = await Promise.all([
      this.prisma.product.groupBy({ by: ["publisher"], where, _count: { _all: true } }),
      this.prisma.productAuthor.groupBy({
        by: ["authorId"],
        // Translators and editors are credits too, but the sidebar says "Author".
        where: { role: "AUTHOR", product: where },
        _count: { _all: true },
      }),
    ]);
    const authors = await this.prisma.author.findMany({
      where: { id: { in: authorCounts.map((row) => row.authorId) } },
      select: { id: true, slug: true, name: true },
    });
    const countOf = new Map(authorCounts.map((row) => [row.authorId, row._count._all]));
    return {
      publishers: publishers
        .map((row) => ({ name: row.publisher, count: row._count._all }))
        .sort((a, b) => byName(a.name, b.name)),
      authors: authors
        .map((a) => ({ slug: a.slug, name: a.name, count: countOf.get(a.id) ?? 0 }))
        .sort((a, b) => byName(a.name, b.name)),
    };
  }

  /** Inactive and unknown slugs are the same 404, so hidden books don't leak. */
  async get(slug: string): Promise<BookDetail> {
    await this.enrichLiveBook(slug);
    const row = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: detailSelect,
    });
    if (!row) throw new NotFoundException("No book with that slug.");
    const {
      images,
      work,
      createdAt,
      updatedAt,
      readOnlineAccess,
      readOnlineUrl,
      editionFeatures,
      heightMm,
      widthMm,
      depthMm,
      weightGrams,
      readingAgeMin,
      tableOfContents,
      editorialReviews,
      ...book
    } = row;
    const { editions, awards, series, ...workFields } = work;
    // A stored list that no longer fits the schema is left out, not a 500.
    const parsedAwards = awardsSchema.safeParse(awards);
    return bookDetailSchema.parse({
      ...book,
      ...toEditionDetails({
        editionFeatures,
        heightMm,
        widthMm,
        depthMm,
        weightGrams,
        readingAgeMin,
        tableOfContents,
        editorialReviews,
      }),
      coverUrl: images[0]?.url ?? null,
      readOnline: toReadOnline({ readOnlineAccess, readOnlineUrl }),
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      work: workFields,
      awards: parsedAwards.success ? parsedAwards.data : [],
      otherEditions: editions.filter((edition) => edition.id !== book.id),
      series: series
        ? bookSeriesInfo(
            series,
            work.id,
            book.language,
            series.works.map((w) => ({
              workId: w.id,
              title: w.title,
              position: w.seriesPosition,
              readingPosition: w.seriesReadingPosition,
              covers: w.seriesCovers,
              editions: w.editions,
            })),
          )
        : null,
    });
  }

  /**
   * A book saved from Open Library, opened for the first time: its description and other
   * print editions (LiveCatalogService.enrich). The work's other cached pages then list
   * the new editions too.
   */
  private async enrichLiveBook(slug: string): Promise<void> {
    if (!this.live.enabled) return;
    const book = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true, workId: true },
    });
    if (book && (await this.live.enrich(book.id))) {
      await this.cache.invalidate([cacheTags.work(book.workId)]);
    }
  }

  /**
   * ★ "Books like this": the nearest books by embedding (cosine similarity ≥
   * `MIN_SIMILARITY`, the same floor as the homepage's personal shelves), one edition per
   * other work, the book's own language first. When that gives fewer than
   * `SIMILAR_LIMIT` (a new book not embedded yet, or an unusual one), the rest is filled
   * by genre and tags: same genre scores 3, each shared tag 1. Only buyable books.
   */
  async similar(slug: string): Promise<SimilarBooksResponse> {
    const book = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true, workId: true, genreId: true, tags: true, language: true },
    });
    if (!book) throw new NotFoundException("No book with that slug.");

    const byVector = await this.prisma.$queryRaw<{ id: string; workId: string }[]>`
      SELECT id, work_id::text AS "workId" FROM (
        SELECT DISTINCT ON (p.work_id) p.id::text AS id, p.work_id,
          e.embedding <=> b.embedding AS distance
        FROM product_embeddings b
        JOIN product_embeddings e ON e.model = b.model
        JOIN products p ON p.id = e.product_id
        WHERE b.product_id = ${book.id}::uuid AND b.model = ${this.embeddings.model}
          AND p.is_active AND p.stock > 0 AND p.work_id <> ${book.workId}::uuid
          AND 1 - (e.embedding <=> b.embedding) >= ${MIN_SIMILARITY}
        ORDER BY p.work_id, (p.language = ${book.language}) DESC, distance, p.id
      ) nearest
      ORDER BY distance, id
      LIMIT ${SIMILAR_LIMIT}`;

    const exclude = [book.workId, ...byVector.map((r) => r.workId)];
    const byTags =
      byVector.length >= SIMILAR_LIMIT
        ? []
        : await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM (
        SELECT DISTINCT ON (work_id) id, score, rating_avg
        FROM (
          SELECT p.id, p.work_id, p.rating_avg,
            (CASE WHEN p.genre_id = ${book.genreId}::uuid THEN 3 ELSE 0 END)
              + cardinality(ARRAY(
                  SELECT unnest(p.tags) INTERSECT SELECT unnest(${book.tags}::text[])
                )) AS score
          FROM products p
          WHERE p.is_active AND p.stock > 0
            AND NOT (p.work_id = ANY(${exclude}::uuid[]))
            AND (p.genre_id = ${book.genreId}::uuid OR p.tags && ${book.tags}::text[])
        ) candidates
        ORDER BY work_id, score DESC, rating_avg DESC, id
      ) best_per_work
      ORDER BY score DESC, rating_avg DESC, id
      LIMIT ${SIMILAR_LIMIT - byVector.length}`;
    const ranked = [...byVector, ...byTags];
    if (ranked.length === 0) return { items: [] };

    const rows = await this.prisma.product.findMany({
      where: { id: { in: ranked.map((r) => r.id) } },
      select: summarySelect,
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return {
      items: ranked.flatMap(({ id }) => {
        const row = byId.get(id);
        return row ? [toSummary(row)] : [];
      }),
    };
  }
}

/** A–Z the German way: case and accents don't split "Ü" from "U". */
const byName = (a: string, b: string) => a.localeCompare(b, "de", { sensitivity: "base" });

/** An age range (CHECKLIST 25.4): the edition's stated reading age falls inside it. */
export function ageWhere(age: AgeRange): Prisma.ProductWhereInput {
  const { minAge, maxAge } = AGE_RANGES[age];
  return { readingAgeMin: { gte: minAge, lte: maxAge } };
}

/**
 * A shelf on the shop's own books (Open Library off or unavailable): the same genre or
 * years the live shelf asks for, so the tab still means what it says.
 */
function withShelf(query: BookListQuery): BookListQuery {
  if (!query.shelf || query.genre) return query;
  const shelf = shelfQuery(query.shelf);
  return {
    ...query,
    ...(shelf.genre && { genre: shelf.genre }),
    ...(shelf.firstPublishedFrom !== undefined &&
      query.publishedAfter === undefined && { publishedAfter: shelf.firstPublishedFrom }),
  };
}
