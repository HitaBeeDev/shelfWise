import { type SearchQueryInput, type SearchResponse } from "@shelfwise/shared";
import { connection } from "next/server";

import { serverGet } from "./server-get";
import { visitorIp } from "./visitor-ip";

/**
 * Not cached here: every search gets its own `searchId` for click tracking, and the API
 * caches results itself.
 */
export async function getSearchResults(query: SearchQueryInput): Promise<SearchResponse> {
  await connection();
  const params = query as Record<string, string | number | boolean | undefined>;
  const result = await serverGet<SearchResponse>("search.query", {}, params, {
    clientIp: await visitorIp(),
  });
  if (!result) throw new Error("Search returned 404");
  return result;
}
