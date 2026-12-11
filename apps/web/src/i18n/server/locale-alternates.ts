import type { Metadata } from "next";

import { LOCALES } from "../config/config.constants";
import { type Locale } from "../config/config.types";
import { DEFAULT_LOCALE, localizeHref } from "../config/localize-href";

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
