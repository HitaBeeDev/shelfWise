/**
 * ★ The withdrawal terms (Widerrufsrecht, §§ 312g, 355 BGB) in one place: the /widerruf
 * page and the note under the buy button both read from here, so they can't disagree.
 *
 * Shop decision (2026-11-18): the customer pays the direct cost of sending books back,
 * which the statutory model text requires us to say. Changing that means changing
 * `RETURN_POSTAGE` and nothing else.
 */
export const WITHDRAWAL_DAYS = 14;

export const RETURN_POSTAGE = "customer" as "customer" | "shop";

/** The line under the buy button. */
export function withdrawalNote(): string {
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
