import { cacheTags, type CatalogFacets } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedFacets(genre?: string): Promise<CatalogFacets> {
  // Remote: shared between serverless instances, whose own memory rarely outlives a request.
  "use cache: remote";
  cacheTag(cacheTags.books, ...(genre ? [cacheTags.genre(genre)] : []));
  cacheLife("hours");
  const result = await serverGet<CatalogFacets>("books.facets", {}, { genre });
  if (!result) throw new Error("Catalog facets returned 404");
  return result;
}
