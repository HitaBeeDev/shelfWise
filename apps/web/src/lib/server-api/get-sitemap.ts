import { atRequestTime } from "./at-request-time";
import { cachedSitemap } from "./cached-sitemap";

/** Slugs of the active books and of the authors and series with one (app/sitemap.ts). */
export async function getSitemap() {
  await atRequestTime();
  return cachedSitemap();
}
