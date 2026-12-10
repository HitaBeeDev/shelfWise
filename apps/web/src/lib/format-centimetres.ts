import { INTL_LOCALE, type Locale } from "@/i18n/config";

export function formatCentimetres(mm: number, lang: Locale): string {
  return (mm / 10).toLocaleString(INTL_LOCALE[lang], { maximumFractionDigits: 1 });
}
