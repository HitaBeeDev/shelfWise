import { cacheTags, type CollectionList } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { HOUR, serverGet } from "./server-get";

export async function cachedCollections(): Promise<CollectionList> {
  "use cache";
  // Book changes (stock, price, withdrawn) show on the shelves too.
  const tags = [cacheTags.collections, cacheTags.books];
  cacheTag(...tags);
  // Read by every page's header. A seasonal shelf may start or end up to an hour late.
  catalogLife("hours");
  return (
    (await serverGet<CollectionList>(
      "collections.list",
      {},
      {},
      { shared: { tags, seconds: HOUR } },
    )) ?? { items: [] }
  );
}
