import { type BookListQueryInput, type BookListResponse, cacheTags } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedBooks(query: BookListQueryInput): Promise<BookListResponse> {
  "use cache";
  cacheTag(cacheTags.books, ...(query.genre ? [cacheTags.genre(query.genre)] : []));
  cacheLife("hours");
  // The input type of coerced query fields is `unknown`; at runtime they're plain values.
  const params = query as Record<string, string | number | boolean | undefined>;
  const result = await serverGet<BookListResponse>("books.list", {}, params);
  if (!result) throw new Error("Book list returned 404");
  return result;
}
