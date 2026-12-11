import type { Locale } from "@/i18n/config/config.types";

import { RETURN_POSTAGE, WITHDRAWAL_DAYS } from "./withdrawal.constants";

/**
 */
export function withdrawalSummary(lang: Locale = "en"): string[] {
  if (lang === "de") {
    return [
      `Du kannst diesen Kauf innerhalb von ${WITHDRAWAL_DAYS} Tagen ohne Angabe von Gründen widerrufen.`,
      "Die Frist beginnt an dem Tag, an dem du (oder eine von dir benannte Person, nicht der Paketdienst) die Bücher erhältst.",
      RETURN_POSTAGE === "customer"
        ? "Wenn du widerrufst, trägst du die unmittelbaren Kosten der Rücksendung; den Rest erstatten wir, einschließlich des ursprünglichen Standardversands."
        : "Wenn du widerrufst, zahlen wir die Rücksendung und erstatten alles, einschließlich des ursprünglichen Standardversands.",
    ];
  }
  return [
    `You can withdraw from this purchase within ${WITHDRAWAL_DAYS} days without giving a reason.`,
    "The period starts on the day you (or someone you name, not the carrier) receive the books.",
    RETURN_POSTAGE === "customer"
      ? "If you withdraw, you pay the direct cost of sending the books back; we refund the rest, including the original standard shipping."
      : "If you withdraw, we pay for sending the books back and refund everything, including the original standard shipping.",
  ];
}
