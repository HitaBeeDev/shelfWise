"use client";

import { useLang } from "@/i18n/client/use-lang";
import { INTL_LOCALE } from "@/i18n/config/config.constants";

export function useMonthName() {
  const lang = useLang();
  return (month: string) =>
    new Intl.DateTimeFormat(INTL_LOCALE[lang], {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${month}-01T00:00:00Z`));
}
