import { cacheTags, type Collection } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedCollection(slug: string): Promise<Collection | null> {
  "use cache";
  cacheTag(cacheTags.collections, cacheTags.books);
  cacheLife("minutes");
  return serverGet<Collection>("collections.get", { slug });
}
