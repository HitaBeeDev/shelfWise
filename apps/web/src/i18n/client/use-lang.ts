"use client";

import { use } from "react";

import { type Locale } from "../config/config.types";
import { DEFAULT_LOCALE } from "../config/localize-href";
import { LocaleContext } from "./client.constants";

/**
 * Reads only the provider, never the pathname, so a page whose path isn't known at build
 * time still prerenders.
 */
export function useLang(): Locale {
  return use(LocaleContext) ?? DEFAULT_LOCALE;
}
