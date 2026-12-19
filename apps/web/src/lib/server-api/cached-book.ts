import { type BookDetail, cacheTags } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { DAY, serverGet } from "./server-get";

export async function cachedBook(slug: string): Promise<BookDetail | null> {
  "use cache";
  const tags = [cacheTags.books, cacheTags.book(slug)];
  cacheTag(...tags);
  cacheLife("days"); // a safety net only; tags do the real invalidation
  return serverGet<BookDetail>("books.get", { slug }, {}, { shared: { tags, seconds: DAY } });
}
