import { type AuthorDetail, cacheTags } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedAuthor(slug: string): Promise<AuthorDetail | null> {
  "use cache";
  cacheTag(cacheTags.books, cacheTags.author(slug));
  cacheLife("days");
  return serverGet<AuthorDetail>("authors.get", { slug });
}
