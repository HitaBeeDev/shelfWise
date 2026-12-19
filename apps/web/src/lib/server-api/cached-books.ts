import { type BookListQueryInput, type BookListResponse, cacheTags } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { HOUR, serverGet } from "./server-get";

export async function cachedBooks(query: BookListQueryInput): Promise<BookListResponse> {
  "use cache";
  const tags = [cacheTags.books, ...(query.genre ? [cacheTags.genre(query.genre)] : [])];
  cacheTag(...tags);
  catalogLife("hours");
  // The input type of coerced query fields is `unknown`; at runtime they're plain values.
  const params = query as Record<string, string | number | boolean | undefined>;
  const result = await serverGet<BookListResponse>("books.list", {}, params, {
    shared: { tags, seconds: HOUR },
  });
  if (!result) throw new Error("Book list returned 404");
  return result;
}
