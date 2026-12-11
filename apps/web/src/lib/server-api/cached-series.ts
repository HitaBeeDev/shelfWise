import { cacheTags, type SeriesDetail } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedSeries(slug: string): Promise<SeriesDetail | null> {
  "use cache";
  // Stock and prices are on it: any book change drops it (admin edits tag `books`).
  cacheTag(cacheTags.books);
  cacheLife("hours");
  return serverGet<SeriesDetail>("series.get", { slug });
}
