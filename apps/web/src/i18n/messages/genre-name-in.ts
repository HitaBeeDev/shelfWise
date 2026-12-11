import type { Locale } from "../config/config.types";
import { hasMessage } from "./has-message";
import { translate } from "./translate";

/** A genre's name in `lang`: the shop's translation when it has one, else `fallback`. */
export function genreNameIn(lang: Locale, slug: string, fallback: string): string {
  const key = `genre.${slug}`;
  return hasMessage(key) ? translate(lang, key) : fallback;
}
