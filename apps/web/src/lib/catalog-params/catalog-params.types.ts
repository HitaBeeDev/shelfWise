/**
 * Catalog filters live in the URL so a filtered page can be shared, bookmarked and
 * crawled. The URL keeps human units (`priceMax=15` in euros); the API takes cents.
 * Unknown or invalid values are dropped, never an error page.
 */
export type CatalogSearchParams = Record<string, string | string[] | undefined>;
