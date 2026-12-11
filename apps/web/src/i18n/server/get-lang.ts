import { type Locale } from "../config/config.types";
import { isLocale } from "../config/is-locale";
import { DEFAULT_LOCALE } from "../config/localize-href";

/** The page's language from its `[lang]` route params (server components, metadata). */
export async function getLang(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}
