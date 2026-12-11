import { GIFT_CARDS_PER_ORDER, giftCardCodeSchema } from "@shelfwise/shared";

import type { TFunction } from "@/i18n/messages/messages.types";

/** The parsed code, or why it can't be added (checked again by the server). */
export function giftCardCodeProblem(
  input: string,
  applied: string[],
  t: TFunction,
  localize: (message: string) => string,
): { code: string } | { problem: string } {
  const parsed = giftCardCodeSchema.safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message;
    return { problem: message ? localize(message) : t("codes.invalid") };
  }
  if (applied.includes(parsed.data)) return { problem: localize("This card is applied already.") };
  if (applied.length >= GIFT_CARDS_PER_ORDER) {
    return { problem: t("codes.atMost", { count: GIFT_CARDS_PER_ORDER }) };
  }
  return { code: parsed.data };
}
