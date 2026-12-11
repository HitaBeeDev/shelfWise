"use client";

import { usePathname } from "next/navigation";

import { type Locale } from "../config/config.types";
import { DEFAULT_LOCALE } from "../config/localize-href";

/**
 * For app/global-error.tsx, which replaces every layout and so sits outside the provider.
 */
export function useLangFromUrl(): Locale {
  return /^\/de(?:\/|$)/.test(usePathname() ?? "") ? "de" : DEFAULT_LOCALE;
}
