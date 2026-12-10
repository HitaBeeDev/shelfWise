import { LOCALES } from "@/i18n/config";

export function generateLanguageParams() {
  return LOCALES.map((lang) => ({ lang }));
}
