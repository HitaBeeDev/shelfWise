/** The catalog masthead's search box (CatalogView), watched by the header. */
export const CATALOG_SEARCH_ID = "catalog-search";

export const isCatalogPath = (pathname: string) =>
  pathname === "/books" || pathname.startsWith("/books/");
