import { cacheTags, type Sitemap } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { HOUR, serverGet } from "./server-get";

export async function cachedSitemap(): Promise<Sitemap> {
  "use cache";
  // Admin book writes (add, deactivate, rename, re-credit) tag `books`.
  const tags = [cacheTags.books];
  cacheTag(...tags);
  cacheLife("hours");
  const result = await serverGet<Sitemap>(
    "sitemap.entries",
    {},
    {},
    { shared: { tags, seconds: HOUR } },
  );
  if (!result) throw new Error("Sitemap returned 404");
  return result;
}
