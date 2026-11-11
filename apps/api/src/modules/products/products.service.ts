import { Injectable, NotFoundException } from "@nestjs/common";
import {
  type BookDetail,
  bookDetailSchema,
  type BookListQuery,
  type BookListResponse,
  productSummarySchema,
} from "@shelfwise/shared";

import { findPage } from "../../common/pagination.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";

// Select only card fields; descriptions, embeddings and author joins stay in the DB.
const summarySelect = {
  id: true,
  slug: true,
  workId: true,
  title: true,
  authorNames: true,
  format: true,
  language: true,
  pages: true,
  priceCents: true,
  stock: true,
  coverId: true,
  ratingAvg: true,
  ratingCount: true,
  genre: { select: { id: true, slug: true, name: true } },
  images: { where: { position: 0 }, orderBy: { id: "asc" }, take: 1, select: { url: true } },
} satisfies Prisma.ProductSelect;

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
  tags: true,
  coverId: true,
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
        return rows.map(({ images, ...row }) =>
          productSummarySchema.parse({
            ...row,
            coverUrl: images[0]?.url ?? null,
          }),
        );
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
    const { images, work, createdAt, updatedAt, ...book } = row;
    const { editions, ...workFields } = work;
    return bookDetailSchema.parse({
      ...book,
      coverUrl: images[0]?.url ?? null,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      work: workFields,
      otherEditions: editions.filter((edition) => edition.id !== book.id),
    });
  }
}
