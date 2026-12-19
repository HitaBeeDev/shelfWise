import { cacheTags, type Collection } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { HOUR, serverGet } from "./server-get";

export async function cachedCollection(slug: string): Promise<Collection | null> {
  "use cache";
  const tags = [cacheTags.collections, cacheTags.books];
  cacheTag(...tags);
  cacheLife("hours");
  return serverGet<Collection>(
    "collections.get",
    { slug },
    {},
    { shared: { tags, seconds: HOUR } },
  );
}
