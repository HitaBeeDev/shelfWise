import { cacheTags, type SeriesDetail } from "@shelfwise/shared";
import { cacheTag } from "next/cache";

import { catalogLife } from "./catalog-life";
import { HOUR, serverGet } from "./server-get";

export async function cachedSeries(slug: string): Promise<SeriesDetail | null> {
  "use cache";
  // Stock and prices are on it: any book change drops it (admin edits tag `books`).
  const tags = [cacheTags.books];
  cacheTag(...tags);
  catalogLife("hours");
  return serverGet<SeriesDetail>("series.get", { slug }, {}, { shared: { tags, seconds: HOUR } });
}
