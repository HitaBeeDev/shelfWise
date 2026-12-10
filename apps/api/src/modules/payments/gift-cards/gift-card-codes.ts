import { createHash, randomInt } from "node:crypto";

import { GIFT_CARD_ALPHABET, normalizeGiftCardCode } from "@shelfwise/shared";

/** The database keeps only the hash, so a leaked table gives no spendable code. */
export const hashGiftCardCode = (code: string) =>
  createHash("sha256").update(normalizeGiftCardCode(code)).digest("hex");

/** ~59 bits from a CSPRNG. */
export function generateGiftCardCode(): string {
  const groups = Array.from({ length: 3 }, () =>
    Array.from({ length: 4 }, () => GIFT_CARD_ALPHABET[randomInt(GIFT_CARD_ALPHABET.length)]).join(
      "",
    ),
  );
  return `SWGC-${groups.join("-")}`;
}
