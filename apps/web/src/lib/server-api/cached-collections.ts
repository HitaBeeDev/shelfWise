import { cacheTags, type CollectionList } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedCollections(): Promise<CollectionList> {
  // Remote: shared between serverless instances, whose own memory rarely outlives a request.
  "use cache: remote";
  // Book changes (stock, price, withdrawn) show on the shelves too.
  cacheTag(cacheTags.collections, cacheTags.books);
  // Read by every page's header. A seasonal shelf may start or end up to an hour late.
  cacheLife("hours");
  return (await serverGet<CollectionList>("collections.list")) ?? { items: [] };
}
