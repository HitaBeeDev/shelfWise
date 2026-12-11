import type { Locale } from "@/i18n/config/config.types";

import { at } from "./at";
import { formats } from "./formats";

export const FORMATS = { en: formats("en"), de: formats("de") };

/** "Thu 19 Nov", "Fri 20 – Tue 24 Nov", or "Mon 30 Nov – Wed 2 Dec". */
export function formatDayRange(earliest: string, latest: string, lang: Locale = "en"): string {
  const { dayFormat, dayOnly } = FORMATS[lang];
  if (earliest === latest) return dayFormat.format(at(earliest));
  const sameMonth = earliest.slice(0, 7) === latest.slice(0, 7);
  const start = (sameMonth ? dayOnly : dayFormat).format(at(earliest));
  return `${start} – ${dayFormat.format(at(latest))}`;
}
