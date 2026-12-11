import { type Locale } from "@/i18n/config/config.types";
import { localizeHref } from "@/i18n/config/localize-href";
import { SITE_URL } from "@/lib/env";

/** Absolute URL of a page in `lang` ("/search" → "https://…/de/search"). */
export const at = (path: string, lang: Locale) => `${SITE_URL}${localizeHref(path, lang)}`;
