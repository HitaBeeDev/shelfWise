import { cacheTags, type Sitemap } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { serverGet } from "./server-get";

export async function cachedSitemap(): Promise<Sitemap> {
  "use cache";
  // Admin book writes (add, deactivate, rename, re-credit) tag `books`.
  cacheTag(cacheTags.books);
  cacheLife("hours");
  const result = await serverGet<Sitemap>("sitemap.entries");
  if (!result) throw new Error("Sitemap returned 404");
  return result;
}
