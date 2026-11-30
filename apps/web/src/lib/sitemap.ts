import type { CollectionList, GenreTree, Sitemap } from "@shelfwise/shared";
import type { MetadataRoute } from "next";

import { LOCALES, localizeHref } from "@/i18n/config";
import { routes } from "@/lib/routes";

/**
 * Public pages that are the same for everyone. Left out on purpose: search results
 * (noindex, endless), cart, checkout, account, auth, tracking and shared wishlists
 * (private or per person), and the admin.
 */
const STATIC_PATHS = [
  routes.home(),
  routes.books(),
  routes.prices(),
  routes.giftCards(),
  routes.support(),
  routes.demo(),
  "/impressum",
  "/datenschutz",
  "/widerruf",
] as const;

type Page = { path: string; lastModified?: string };

/**
 * Every page once per language, each listing all its language versions (hreflang), so a
 * search engine pairs /books with /de/books. English, at the unprefixed URLs, is the
 * x-default.
 */
function localized(siteUrl: string, { path, lastModified }: Page): MetadataRoute.Sitemap {
  const url = (lang: (typeof LOCALES)[number]) => `${siteUrl}${localizeHref(path, lang)}`;
  const languages = {
    ...Object.fromEntries(LOCALES.map((lang) => [lang, url(lang)])),
    "x-default": url("en"),
  };
  return LOCALES.map((lang) => ({
    url: url(lang),
    ...(lastModified ? { lastModified } : {}),
    alternates: { languages },
  }));
}

/** The sitemap's entries from the API's slugs, the genre tree and today's collections. */
export function buildSitemap(
  siteUrl: string,
  { books, authors, series }: Sitemap,
  genres: GenreTree,
  collections: CollectionList,
): MetadataRoute.Sitemap {
  const pages: Page[] = [
    ...STATIC_PATHS.map((path) => ({ path })),
    ...genres.flatMap((g) => [g, ...g.children]).map((g) => ({ path: routes.genre(g.slug) })),
    ...collections.items.map((c) => ({ path: routes.collection(c.slug) })),
    ...books.map((b) => ({ path: routes.book(b.slug), lastModified: b.updatedAt })),
    ...authors.map((a) => ({ path: routes.author(a.slug), lastModified: a.updatedAt })),
    ...series.map((s) => ({ path: routes.series(s.slug), lastModified: s.updatedAt })),
  ];
  return pages.flatMap((page) => localized(siteUrl, page));
}
