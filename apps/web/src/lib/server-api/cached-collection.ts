import { cacheTags, type Collection } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { HOUR, serverGet } from "./server-get";

export async function cachedCollection(slug: string): Promise<Collection | null> {
  "use cache";
  const tags = [cacheTags.collections, cacheTags.books];
  cacheTag(...tags);
  catalogLife("hours");
  return serverGet<Collection>(
    "collections.get",
    { slug },
    {},
    { shared: { tags, seconds: HOUR } },
  );
}
