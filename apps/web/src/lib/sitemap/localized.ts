import type { MetadataRoute } from "next";

import { LOCALES } from "@/i18n/config/config.constants";
import { localizeHref } from "@/i18n/config/localize-href";

import { Page } from "./sitemap.types";

/**
 * Every page once per language, each listing all its language versions (hreflang), so a
 * search engine pairs /books with /de/books. English, at the unprefixed URLs, is the
 * x-default.
 */
export function localized(siteUrl: string, { path, lastModified }: Page): MetadataRoute.Sitemap {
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
