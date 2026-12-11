import { Locale } from "./config.types";
import { hasGermanPrefix } from "./has-german-prefix";

export const DEFAULT_LOCALE: Locale = "en";

/** Paths that are never localized: the admin panel, API routes, invoices, the design page. */
export const UNLOCALIZED = /^\/(?:admin|api|invoice|design|_next)(?:[/?#]|$)/;

/**
 * The href for `lang`: "/books" → "/de/books" in German, unchanged in English.
 * External links, unlocalized paths and already-prefixed hrefs pass through.
 */
export function localizeHref(href: string, lang: Locale): string {
  if (lang === DEFAULT_LOCALE) return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  if (UNLOCALIZED.test(href) || hasGermanPrefix(href)) return href;
  if (href === "/") return "/de";
  if (href.startsWith("/?") || href.startsWith("/#")) return `/de${href.slice(1)}`;
  return `/de${href}`;
}
