import type { Locale } from "@/i18n/config/config.types";

export const formats = (lang: Locale) => ({
  dayFormat: new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }),
  dayOnly: new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
  }),
});
