import { INTL_LOCALE } from "@/i18n/config/config.constants";
import { type Locale } from "@/i18n/config/config.types";

export function formatCentimetres(mm: number, lang: Locale): string {
  return (mm / 10).toLocaleString(INTL_LOCALE[lang], { maximumFractionDigits: 1 });
}
