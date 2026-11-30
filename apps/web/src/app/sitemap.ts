import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/env";
import { getCollections, getGenreTree, getSitemap } from "@/lib/server-api";
import { buildSitemap } from "@/lib/sitemap";

/**
 * /sitemap.xml: every public page in English and German, with hreflang alternates. Built
 * per request from cached API reads (tagged `books`, `genres`, `collections`), so admin
 * edits show up without a deploy and the build never needs the API.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [entries, genres, collections] = await Promise.all([
    getSitemap(),
    getGenreTree(),
    getCollections(),
  ]);
  return buildSitemap(SITE_URL, entries, genres, collections);
}
