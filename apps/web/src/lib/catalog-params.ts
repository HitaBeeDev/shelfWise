import {
  ageRangeSchema,
  type BookListQueryInput,
  bookSortSchema,
  catalogShelfSchema,
  editionFilterSchema,
  slugSchema,
} from "@shelfwise/shared";

/**
 * Catalog filters live in the URL so a filtered page can be shared, bookmarked and
 * crawled. The URL keeps human units (`priceMax=15` in euros); the API takes cents.
 * Unknown or invalid values are dropped, never an error page.
 */
export type CatalogSearchParams = Record<string, string | string[] | undefined>;

export const CATALOG_PAGE_SIZE = 24;

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const int = (value: string | undefined) => {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(n) ? Math.round(n) : undefined;
};
const euroCents = (value: string | undefined) => {
  const n = Number(value?.replace(",", "."));
  return value && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
};

export function toBookListQuery(params: CatalogSearchParams, genre?: string): BookListQueryInput {
  const format = one(params.format);
  const language = one(params.language);
  const sort = bookSortSchema.safeParse(one(params.sort));
  const page = int(one(params.page));
  const rating = Number(one(params.rating));
  const author = slugSchema.safeParse(one(params.author));
  const publisher = one(params.publisher)?.trim().slice(0, 120);
  const age = ageRangeSchema.safeParse(one(params.age));
  const edition = editionFilterSchema.safeParse(one(params.edition));
  // A live-catalog shelf, on "All books" only (D11).
  const shelf = catalogShelfSchema.safeParse(one(params.shelf));

  return {
    genre,
    author: author.success ? author.data : undefined,
    publisher: publisher || undefined,
    age: age.success ? age.data : undefined,
    edition: edition.success ? edition.data : undefined,
    priceMinCents: euroCents(one(params.priceMin)),
    priceMaxCents: euroCents(one(params.priceMax)),
    format: format === "PAPERBACK" || format === "HARDCOVER" ? format : undefined,
    language: language === "en" || language === "de" ? language : undefined,
    pagesMin: int(one(params.pagesMin)),
    pagesMax: int(one(params.pagesMax)),
    publishedAfter: int(one(params.after)),
    ratingMin: rating >= 1 && rating <= 5 ? rating : undefined,
    // In stock unless explicitly turned off.
    inStock: one(params.inStock) === "false" ? false : undefined,
    awardWinner: one(params.award) === "won" ? true : undefined,
    sort: sort.success ? sort.data : "relevance",
    shelf: !genre && shelf.success ? shelf.data : undefined,
    page: page && page > 0 ? page : 1,
    limit: CATALOG_PAGE_SIZE,
  };
}

/** Every filter's URL param (not sort or page). */
export const FILTER_KEYS = [
  "author",
  "publisher",
  "priceMin",
  "priceMax",
  "format",
  "language",
  "pagesMin",
  "pagesMax",
  "after",
  "rating",
  "age",
  "edition",
  "inStock",
  "award",
] as const;

/** True when any filter (not sort or page) is set: drives "Clear filters". */
export function hasActiveFilters(params: CatalogSearchParams): boolean {
  return FILTER_KEYS.some((key) => one(params[key]) !== undefined);
}

/** The same URL with some params changed (`undefined` removes one). */
export function withParams(
  pathname: string,
  current: URLSearchParams | CatalogSearchParams,
  changes: Record<string, string | undefined>,
): string {
  const next = new URLSearchParams();
  const entries =
    current instanceof URLSearchParams
      ? [...current.entries()]
      : Object.entries(current).flatMap(([k, v]) => {
          const value = one(v);
          return value === undefined ? [] : [[k, value] as [string, string]];
        });
  for (const [key, value] of entries) next.set(key, value);
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === "") next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}
