import { cacheTags, type SearchResponse } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

/** Enough results for the hero's cover composition (five with covers) and the counts. */
export const SHOWCASE_LIMIT = 8;

export async function cachedSearchShowcase(q: string): Promise<SearchResponse> {
  "use cache";
  cacheTag(cacheTags.books);
  cacheLife("hours");
  const result = await serverGet<SearchResponse>("search.query", {}, { q, limit: SHOWCASE_LIMIT });
  if (!result) throw new Error("Search returned 404");
  return result;
}
