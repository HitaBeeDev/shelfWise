import { cacheTags, type SearchResponse } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { HOUR, serverGet } from "./server-get";

/** Enough results for the hero's cover composition (five with covers) and the counts. */
export const SHOWCASE_LIMIT = 8;

export async function cachedSearchShowcase(q: string): Promise<SearchResponse> {
  "use cache";
  const tags = [cacheTags.books];
  cacheTag(...tags);
  cacheLife("hours");
  const result = await serverGet<SearchResponse>(
    "search.query",
    {},
    { q, limit: SHOWCASE_LIMIT },
    { shared: { tags, seconds: HOUR } },
  );
  if (!result) throw new Error("Search returned 404");
  return result;
}
