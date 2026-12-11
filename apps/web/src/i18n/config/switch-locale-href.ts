import { Locale } from "./config.types";
import { localizeHref } from "./localize-href";
import { stripLocale } from "./strip-locale";

/** The same page in the other language, for the EN / DE switch. */
export function switchLocaleHref(pathname: string, search: string, target: Locale): string {
  return localizeHref(`${stripLocale(pathname)}${search}`, target);
}
