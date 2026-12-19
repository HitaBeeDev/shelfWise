import { type AuthorDetail, cacheTags } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { DAY, serverGet } from "./server-get";

export async function cachedAuthor(slug: string): Promise<AuthorDetail | null> {
  "use cache";
  const tags = [cacheTags.books, cacheTags.author(slug)];
  cacheTag(...tags);
  cacheLife("days");
  return serverGet<AuthorDetail>("authors.get", { slug }, {}, { shared: { tags, seconds: DAY } });
}
