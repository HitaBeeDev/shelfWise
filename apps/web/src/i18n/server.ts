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
