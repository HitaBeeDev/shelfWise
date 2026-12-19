import { cacheTags, type CollectionList } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { HOUR, serverGet } from "./server-get";

export async function cachedCollections(): Promise<CollectionList> {
  "use cache";
  // Book changes (stock, price, withdrawn) show on the shelves too.
  const tags = [cacheTags.collections, cacheTags.books];
  cacheTag(...tags);
  // Read by every page's header. A seasonal shelf may start or end up to an hour late.
  cacheLife("hours");
  return (
    (await serverGet<CollectionList>(
      "collections.list",
      {},
      {},
      { shared: { tags, seconds: HOUR } },
    )) ?? { items: [] }
  );
}
