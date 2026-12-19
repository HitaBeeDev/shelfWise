import { cacheTags, type SeriesDetail } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { HOUR, serverGet } from "./server-get";

export async function cachedSeries(slug: string): Promise<SeriesDetail | null> {
  "use cache";
  // Stock and prices are on it: any book change drops it (admin edits tag `books`).
  const tags = [cacheTags.books];
  cacheTag(...tags);
  cacheLife("hours");
  return serverGet<SeriesDetail>("series.get", { slug }, {}, { shared: { tags, seconds: HOUR } });
}
