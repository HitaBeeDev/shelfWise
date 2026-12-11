import { firstParam } from "@/lib/first-param";

import { CatalogSearchParams } from "./catalog-params.types";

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
  return FILTER_KEYS.some((key) => firstParam(params[key]) !== undefined);
}
