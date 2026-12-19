import { cacheTags, type CatalogFacets } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { HOUR, serverGet } from "./server-get";

export async function cachedFacets(genre?: string): Promise<CatalogFacets> {
  "use cache";
  const tags = [cacheTags.books, ...(genre ? [cacheTags.genre(genre)] : [])];
  cacheTag(...tags);
  cacheLife("hours");
  const result = await serverGet<CatalogFacets>(
    "books.facets",
    {},
    { genre },
    { shared: { tags, seconds: HOUR } },
  );
  if (!result) throw new Error("Catalog facets returned 404");
  return result;
}
