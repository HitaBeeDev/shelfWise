import { type Locale } from "../config/config.types";
import { build } from "./build";

export const cache = new Map<Locale, ReturnType<typeof build>>();

/** Date, number and list formatting for one language (cached per language). */
export function formatters(lang: Locale) {
  let f = cache.get(lang);
  if (!f) cache.set(lang, (f = build(lang)));
  return f;
}
