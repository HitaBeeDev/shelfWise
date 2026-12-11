import { INTL_LOCALE } from "@/i18n/config/config.constants";
import { type Locale } from "@/i18n/config/config.types";

export const time = (iso: string, lang: Locale) =>
  new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Berlin",
  }).format(new Date(iso));
