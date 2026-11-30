import type { Metadata } from "next";

import { DEFAULT_LOCALE, isLocale, type Locale, LOCALES, localizeHref } from "./config";
import { getT, type MessageKey } from "./messages";

/** The page's language from its `[lang]` route params (server components, metadata). */
export async function getLang(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}

/** `const t = await getServerT(params)` in pages and `generateMetadata`. */
export async function getServerT(params: Promise<{ lang: string }>) {
  return getT(await getLang(params));
}

/**
 * A public page's `alternates`: its canonical URL in its own language, and every language
 * version for hreflang (English, at the unprefixed URLs, is the x-default). Relative URLs;
 * the layout's `metadataBase` makes them absolute. `path` is the English path ("/books").
 */
export function localeAlternates(path: string, lang: Locale): Metadata["alternates"] {
  return {
    canonical: localizeHref(path, lang),
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, localizeHref(path, l)])),
      "x-default": localizeHref(path, DEFAULT_LOCALE),
    },
  };
}

/** Open Graph locales (language_TERRITORY), matching INTL_LOCALE. */
const OG_LOCALE: Record<Locale, string> = { en: "en_IE", de: "de_DE" };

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

/**
 * A public page's metadata: its title and description, canonical and hreflang, and the
 * same for link previews (Open Graph replaces the layout's as a whole, so it's rebuilt
 * from `defaultOpenGraph`). `path` is the English path ("/books").
 */
export function publicPageMetadata(
  path: string,
  lang: Locale,
  { title, description }: { title: string; description: string },
): Metadata {
  return {
    title,
    description,
    alternates: localeAlternates(path, lang),
    openGraph: {
      ...defaultOpenGraph(lang),
      title,
      description,
      url: localizeHref(path, lang),
    },
  };
}

/**
 * `export const generateMetadata = privateMetadata("accountPage.orders")`: a translated
 * title for a private page that search engines must not index.
 */
export const privateMetadata =
  (key: MessageKey) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => ({
    title: (await getServerT(params))(key),
    robots: { index: false, follow: false },
  });
