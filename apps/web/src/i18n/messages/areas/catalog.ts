import { catalogFacetPicker } from "./catalog/facet-picker";
import { catalogGeneral } from "./catalog/general";
import { catalogTheSameDefault } from "./catalog/the-same-default";

/** The catalog (/books, /books/[genre]): filters, chips, sorting. */
export const catalog = {
  ...catalogGeneral,
  ...catalogFacetPicker,
  ...catalogTheSameDefault,
};
