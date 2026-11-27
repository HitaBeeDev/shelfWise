/**
 * The shop's languages (docs/DECISIONS.md D1). English lives at today's URLs (/books);
 * German under /de (/de/books). `src/proxy.ts` rewrites the unprefixed English URLs to
 * the `[lang]` route internally, so no English link ever changes.
 *
 * One language drives everything: the interface text, the example searches and the
 * German-first or English-first shelves. Search understands both either way.
 *
 * A plain module: the proxy, server components and the browser all import it.
 */
export const LOCALES = ["en", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const isLocale = (value: unknown): value is Locale => value === "en" || value === "de";

/** Paths that are never localized: the admin panel, API routes, invoices, the design page. */
const UNLOCALIZED = /^\/(?:admin|api|invoice|design|_next)(?:[/?#]|$)/;

/** True for /de, /de/…, /de?…, /de#…. */
const hasGermanPrefix = (path: string) => /^\/de(?:[/?#]|$)/.test(path);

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

/** The path without its language prefix: "/de/books" → "/books", "/de" → "/". */
export function stripLocale(pathname: string): string {
  if (pathname === "/de" || pathname === "/en") return "/";
  if (pathname.startsWith("/de/") || pathname.startsWith("/en/")) return pathname.slice(3);
  return pathname;
}

/** The same page in the other language, for the EN / DE switch. */
export function switchLocaleHref(pathname: string, search: string, target: Locale): string {
  return localizeHref(`${stripLocale(pathname)}${search}`, target);
}

/** BCP 47 tags for Intl (prices, dates, numbers). */
export const INTL_LOCALE: Record<Locale, string> = { en: "en-IE", de: "de-DE" };

/** Navigations through the shop's links carry this transition type: the page transition plays for it. */
export const PAGE_TRANSITION = "page";
