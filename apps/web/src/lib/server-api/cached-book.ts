import { type BookDetail, cacheTags } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { DAY, serverGet } from "./server-get";

export async function cachedBook(slug: string): Promise<BookDetail | null> {
  "use cache";
  const tags = [cacheTags.books, cacheTags.book(slug)];
  cacheTag(...tags);
  catalogLife("days"); // a safety net only; tags do the real invalidation
  return serverGet<BookDetail>("books.get", { slug }, {}, { shared: { tags, seconds: DAY } });
}
