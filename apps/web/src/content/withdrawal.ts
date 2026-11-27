/**
 * ★ The withdrawal terms (Widerrufsrecht, §§ 312g, 355 BGB) in one place: the /widerruf
 * page and the note under the buy button both read from here, so they can't disagree.
 *
 * Shop decision (2026-11-18): the customer pays the direct cost of sending books back,
 * which the statutory model text requires us to say. Changing that means changing
 * `RETURN_POSTAGE` and nothing else.
 */
import type { Locale } from "@/i18n/config";

export const WITHDRAWAL_DAYS = 14;

export const RETURN_POSTAGE = "customer" as "customer" | "shop";

/** The line under the buy button. */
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

/** The sentence on return costs in the statutory model text (Anlage 1 zu Art. 246a EGBGB). */
export function returnCostSentence(): string {
  return RETURN_POSTAGE === "customer"
    ? "Sie tragen die unmittelbaren Kosten der Rücksendung der Waren."
    : "Wir tragen die Kosten der Rücksendung der Waren.";
}

/**
 * ★ The withdrawal information on checkout's review step (CHECKLIST 25.7, 25.9): a plain
 * summary of the statutory terms right before "Buy now"; the full Widerrufsbelehrung and
 * the model form are one link away (/widerruf).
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
