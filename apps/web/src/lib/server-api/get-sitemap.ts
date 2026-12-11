import { connection } from "next/server";

import { cachedSitemap } from "./cached-sitemap";

/** Slugs of the active books and of the authors and series with one (app/sitemap.ts). */
export async function getSitemap() {
  await connection();
  return cachedSitemap();
}
