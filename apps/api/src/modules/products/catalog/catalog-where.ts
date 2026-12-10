import {
  AGE_RANGES,
  type AgeRange,
  type BookListQuery,
  SPECIAL_EDITION_FEATURES,
} from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { shelfQuery } from "./catalog-shelves.js";
import type { MemorySort } from "./catalog-sort.js";

/** The rest are in catalog-sort.ts. */
export const SQL_SORTS: Record<
  Exclude<BookListQuery["sort"], MemorySort>,
  Prisma.ProductOrderByWithRelationInput
> = {
  // No text query here; matches the mock's popularity fallback.
  relevance: { ratingCount: "desc" },
  price_asc: { priceCents: "asc" },
  price_desc: { priceCents: "desc" },
  newest: { publishedYear: "desc" },
  rating: { ratingAvg: "desc" },
  added: { createdAt: "desc" },
};

/** Every catalog filter as one predicate, shared by the page and its total. */
export function catalogWhere(query: BookListQuery): Prisma.ProductWhereInput {
  return {
    isActive: true,
    ...(query.inStock !== false && { stock: { gt: 0 } }),
    ...(query.genre && genreWhere(query.genre)),
    ...(query.author && { authors: { some: { author: { slug: query.author } } } }),
    priceCents: { gte: query.priceMinCents, lte: query.priceMaxCents },
    pages: { gte: query.pagesMin, lte: query.pagesMax },
    publishedYear: { gte: query.publishedAfter, lte: query.publishedBefore },
    format: query.format,
    language: query.language,
    ...(query.tag && { tags: { has: query.tag } }),
    ratingAvg: { gte: query.ratingMin },
    // Awards live on the work; a nomination isn't a win.
    ...(query.awardWinner && { work: { awards: { array_contains: [{ result: "won" }] } } }),
    ...(query.publisher && { publisher: { equals: query.publisher, mode: "insensitive" } }),
    ...(query.age && ageWhere(query.age)),
    ...(query.edition && {
      editionFeatures:
        query.edition === "signed" ? { has: "signed" } : { hasSome: [...SPECIAL_EDITION_FEATURES] },
    }),
  };
}

/** A genre includes its subgenres. */
export function genreWhere(genre: string): Prisma.ProductWhereInput {
  return { genre: { OR: [{ slug: genre }, { parent: { slug: genre } }] } };
}

export function ageWhere(age: AgeRange): Prisma.ProductWhereInput {
  const { minAge, maxAge } = AGE_RANGES[age];
  return { readingAgeMin: { gte: minAge, lte: maxAge } };
}

/** Without Open Library, keeps a shelf meaning what it says on the shop's own books. */
export function withShelf(query: BookListQuery): BookListQuery {
  if (!query.shelf || query.genre) return query;
  const shelf = shelfQuery(query.shelf);
  return {
    ...query,
    ...(shelf.genre && { genre: shelf.genre }),
    ...(shelf.firstPublishedFrom !== undefined &&
      query.publishedAfter === undefined && { publishedAfter: shelf.firstPublishedFrom }),
  };
}
