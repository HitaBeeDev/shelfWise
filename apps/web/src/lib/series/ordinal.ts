import type { Locale } from "@/i18n/config/config.types";
import { formatters } from "@/i18n/format/formatters";

/** 1 → "1st", 2 → "2nd", 23 → "23rd" (German: "1.", "2."). */
export const ordinal = (n: number, lang: Locale = "en") => formatters(lang).ordinal(n);
