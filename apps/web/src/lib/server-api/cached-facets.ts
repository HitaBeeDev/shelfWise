import { cacheTags, type CatalogFacets } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { HOUR, serverGet } from "./server-get";

export async function cachedFacets(genre?: string): Promise<CatalogFacets> {
  "use cache";
  const tags = [cacheTags.books, ...(genre ? [cacheTags.genre(genre)] : [])];
  cacheTag(...tags);
  catalogLife("hours");
  const result = await serverGet<CatalogFacets>(
    "books.facets",
    {},
    { genre },
    { shared: { tags, seconds: HOUR } },
  );
  if (!result) throw new Error("Catalog facets returned 404");
  return result;
}
