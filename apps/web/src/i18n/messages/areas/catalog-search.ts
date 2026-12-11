import { catalogSearchAuthors } from "./catalog-search/authors";
import { catalogSearchCollections } from "./catalog-search/collections";
import { catalogSearchSearchPage } from "./catalog-search/search-page";

/** Search results, series, author and collection pages. */
export const catalogSearch = {
  ...catalogSearchSearchPage,
  ...catalogSearchCollections,
  ...catalogSearchAuthors,
};
