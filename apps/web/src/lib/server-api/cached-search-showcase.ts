import { cacheTags, type SearchResponse } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { HOUR, serverGet } from "./server-get";

/** Enough results for the hero's cover composition (five with covers) and the counts. */
export const SHOWCASE_LIMIT = 8;

export async function cachedSearchShowcase(q: string): Promise<SearchResponse> {
  "use cache";
  const tags = [cacheTags.books];
  cacheTag(...tags);
  catalogLife("hours");
  const result = await serverGet<SearchResponse>(
    "search.query",
    {},
    { q, limit: SHOWCASE_LIMIT },
    { shared: { tags, seconds: HOUR } },
  );
  if (!result) throw new Error("Search returned 404");
  return result;
}
