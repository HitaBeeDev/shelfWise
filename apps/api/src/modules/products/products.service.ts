import { Injectable, NotFoundException } from "@nestjs/common";
import {
  awardsSchema,
  type BookDetail,
  bookDetailSchema,
  type BookListQuery,
  type BookListResponse,
  type SimilarBooksResponse,
} from "@shelfwise/shared";

import { findPage } from "../../common/pagination.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { editionDetailsSelect, toEditionDetails } from "./edition-details.js";
import { summarySelect, toSummary } from "./product-summary.js";
import { readOnlineSelect, toReadOnline } from "./read-online.js";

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

const sorts: Record<BookListQuery["sort"], Prisma.ProductOrderByWithRelationInput> = {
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
  constructor(private readonly prisma: PrismaService) {}

  list(query: BookListQuery): Promise<BookListResponse> {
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
    };
    return findPage(query, {
      count: () => this.prisma.product.count({ where }),
      fetch: async (window) => {
        const rows = await this.prisma.product.findMany({
          where,
          select: summarySelect,
          orderBy: [sorts[query.sort], { id: "asc" }],
          ...window,
        });
        return rows.map(toSummary);
      },
    });
  }

  /** Inactive and unknown slugs are the same 404, so hidden books don't leak. */
  async get(slug: string): Promise<BookDetail> {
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
    const { editions, awards, ...workFields } = work;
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
    });
  }

  /**
   * "Books like this" until embeddings exist (Phase 12): same genre scores 3, each shared
   * tag scores 1. Other editions of the same work are left out, and each other work
   * appears once (its best-scoring, then best-rated edition). Only buyable books.
   */
  async similar(slug: string): Promise<SimilarBooksResponse> {
    const book = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true, workId: true, genreId: true, tags: true },
    });
    if (!book) throw new NotFoundException("No book with that slug.");

    const ranked = await this.prisma.$queryRaw<{ id: string }[]>`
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
            AND p.work_id <> ${book.workId}::uuid
            AND (p.genre_id = ${book.genreId}::uuid OR p.tags && ${book.tags}::text[])
        ) candidates
        ORDER BY work_id, score DESC, rating_avg DESC, id
      ) best_per_work
      ORDER BY score DESC, rating_avg DESC, id
      LIMIT ${SIMILAR_LIMIT}`;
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
