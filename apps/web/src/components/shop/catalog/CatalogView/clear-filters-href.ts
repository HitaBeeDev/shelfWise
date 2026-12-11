import type { CatalogSearchParams } from "@/lib/catalog-params/catalog-params.types";
import { FILTER_KEYS } from "@/lib/catalog-params/has-active-filters";
import { withParams } from "@/lib/catalog-params/with-params";

/** The same page with every filter (and the page number) dropped; sort stays. */
export function clearFiltersHref(basePath: string, searchParams: CatalogSearchParams) {
  return withParams(
    basePath,
    searchParams,
    Object.fromEntries([["page", undefined], ...FILTER_KEYS.map((k) => [k, undefined])]) as Record<
      string,
      undefined
    >,
  );
}
