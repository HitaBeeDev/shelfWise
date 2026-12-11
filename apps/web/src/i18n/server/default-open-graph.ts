import type { Metadata } from "next";

import { LOCALES } from "../config/config.constants";
import { type Locale } from "../config/config.types";
import { getT } from "../messages/get-t";

/** Open Graph locales (language_TERRITORY), matching INTL_LOCALE. */
export const OG_LOCALE: Record<Locale, string> = { en: "en_IE", de: "de_DE" };

/**
 * The Open Graph every page starts from (the layout uses it as is): site name, locale,
 * the share image in the page's language (public/og/, 1200×630).
 */
export function defaultOpenGraph(lang: Locale): NonNullable<Metadata["openGraph"]> {
  const t = getT(lang);
  return {
    type: "website",
    siteName: "Shelfwise",
    locale: OG_LOCALE[lang],
    alternateLocale: LOCALES.filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
    title: "Shelfwise",
    description: t("site.description"),
    images: [{ url: `/og/${lang}.png`, width: 1200, height: 630, alt: t("site.ogImageAlt") }],
  };
}
