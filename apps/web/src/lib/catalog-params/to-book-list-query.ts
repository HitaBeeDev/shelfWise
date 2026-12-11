import {
  ageRangeSchema,
  type BookListQueryInput,
  bookSortSchema,
  catalogShelfSchema,
  editionFilterSchema,
  slugSchema,
} from "@shelfwise/shared";

import { firstParam } from "@/lib/first-param";

import { CatalogSearchParams } from "./catalog-params.types";
import { euroCents } from "./euro-cents";
import { int } from "./int";

export const CATALOG_PAGE_SIZE = 24;

export function toBookListQuery(params: CatalogSearchParams, genre?: string): BookListQueryInput {
  const format = firstParam(params.format);
  const language = firstParam(params.language);
  const sort = bookSortSchema.safeParse(firstParam(params.sort));
  const page = int(firstParam(params.page));
  const rating = Number(firstParam(params.rating));
  const author = slugSchema.safeParse(firstParam(params.author));
  const publisher = firstParam(params.publisher)?.trim().slice(0, 120);
  const age = ageRangeSchema.safeParse(firstParam(params.age));
  const edition = editionFilterSchema.safeParse(firstParam(params.edition));
  // A live-catalog shelf, on "All books" only (D11).
  const shelf = catalogShelfSchema.safeParse(firstParam(params.shelf));

  return {
    genre,
    author: author.success ? author.data : undefined,
    publisher: publisher || undefined,
    age: age.success ? age.data : undefined,
    edition: edition.success ? edition.data : undefined,
    priceMinCents: euroCents(firstParam(params.priceMin)),
    priceMaxCents: euroCents(firstParam(params.priceMax)),
    format: format === "PAPERBACK" || format === "HARDCOVER" ? format : undefined,
    language: language === "en" || language === "de" ? language : undefined,
    pagesMin: int(firstParam(params.pagesMin)),
    pagesMax: int(firstParam(params.pagesMax)),
    publishedAfter: int(firstParam(params.after)),
    ratingMin: rating >= 1 && rating <= 5 ? rating : undefined,
    // In stock unless explicitly turned off.
    inStock: firstParam(params.inStock) === "false" ? false : undefined,
    awardWinner: firstParam(params.award) === "won" ? true : undefined,
    sort: sort.success ? sort.data : "relevance",
    shelf: !genre && shelf.success ? shelf.data : undefined,
    page: page && page > 0 ? page : 1,
    limit: CATALOG_PAGE_SIZE,
  };
}
