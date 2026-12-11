import { LOCALES } from "@/i18n/config/config.constants";

export function generateLanguageParams() {
  return LOCALES.map((lang) => ({ lang }));
}
