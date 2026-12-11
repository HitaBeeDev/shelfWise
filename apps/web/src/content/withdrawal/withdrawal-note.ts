import type { Locale } from "@/i18n/config/config.types";

import { RETURN_POSTAGE, WITHDRAWAL_DAYS } from "./withdrawal.constants";

export function withdrawalNote(lang: Locale = "en"): string {
  if (lang === "de") {
    return RETURN_POSTAGE === "customer"
      ? `${WITHDRAWAL_DAYS} Tage Bedenkzeit. Das Rückporto trägst du.`
      : `${WITHDRAWAL_DAYS} Tage Bedenkzeit, kostenlose Rücksendung.`;
  }
  return RETURN_POSTAGE === "customer"
    ? `${WITHDRAWAL_DAYS} days to change your mind. Return postage is on you.`
    : `${WITHDRAWAL_DAYS} days to change your mind, free returns.`;
}
