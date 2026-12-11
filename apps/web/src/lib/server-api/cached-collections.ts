import { cacheTags, type CollectionList } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedCollections(): Promise<CollectionList> {
  "use cache";
  // Book changes (stock, price, withdrawn) show on the shelves too.
  cacheTag(cacheTags.collections, cacheTags.books);
  // Short: a seasonal shelf starts or ends at Berlin midnight, with no write to revalidate.
  cacheLife("minutes");
  return (await serverGet<CollectionList>("collections.list")) ?? { items: [] };
}
