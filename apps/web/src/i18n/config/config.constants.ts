import { Locale } from "./config.types";

/**
 * See docs/DECISIONS.md D1. `src/proxy.ts` rewrites unprefixed English URLs to the
 * `[lang]` route internally, so no English link ever changes. A plain module: the proxy,
 * server components and the browser all import it.
 */
export const LOCALES = ["en", "de"] as const;

export const INTL_LOCALE: Record<Locale, string> = { en: "en-IE", de: "de-DE" };

/** Navigations through the shop's links carry this transition type: the page transition plays for it. */
export const PAGE_TRANSITION = "page";
