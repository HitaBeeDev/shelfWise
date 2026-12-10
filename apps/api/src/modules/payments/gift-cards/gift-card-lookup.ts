import { normalizeGiftCardCode } from "@shelfwise/shared";

import { Prisma } from "../../../generated/prisma/client.js";
import { hashGiftCardCode } from "./gift-card-codes.js";
import { type CardRow, unusable } from "./gift-card-status.js";

const COLUMNS = Prisma.sql`id::text, last4, initial_cents AS "initialCents",
  balance_cents AS "balanceCents", deliver_on AS "deliverOn", expires_on AS "expiresOn",
  wallet_user_id::text AS "walletUserId", added_to_wallet_at AS "addedToWalletAt"`;

/**
 * In spending order: typed codes first, then wallet cards expiring soonest. `lock` takes
 * row locks in id order.
 */
export async function resolveGiftCards(
  db: Prisma.TransactionClient,
  input: { codes: readonly string[]; walletUserId: string | null; today: string; lock: boolean },
): Promise<{
  cards: (CardRow & { source: "code" | "store_credit" })[];
  errors: { code: string; message: string }[];
}> {
  const hashes = input.codes.map(hashGiftCardCode);
  const forUpdate = input.lock ? Prisma.sql`ORDER BY id FOR UPDATE` : Prisma.empty;
  const byCode =
    hashes.length === 0
      ? []
      : await db.$queryRaw<(CardRow & { codeHash: string })[]>`
          SELECT ${COLUMNS}, code_hash AS "codeHash" FROM gift_cards
          WHERE code_hash IN (${Prisma.join(hashes)}) ${forUpdate}`;
  const wallet = input.walletUserId
    ? await db.$queryRaw<CardRow[]>`
        SELECT ${COLUMNS} FROM gift_cards
        WHERE wallet_user_id = ${input.walletUserId}::uuid AND balance_cents > 0 ${forUpdate}`
    : [];

  const cards: (CardRow & { source: "code" | "store_credit" })[] = [];
  const errors: { code: string; message: string }[] = [];
  const seen = new Set<string>();
  input.codes.forEach((code, i) => {
    const card = byCode.find((c) => c.codeHash === hashes[i]);
    const shown = normalizeGiftCardCode(code);
    if (!card) return errors.push({ code: shown, message: "We don't know this gift card code." });
    if (seen.has(card.id))
      return errors.push({ code: shown, message: "This card is applied already." });
    seen.add(card.id);
    const problem = unusable(card, input.today);
    if (problem) return errors.push({ code: shown, message: problem });
    cards.push({ ...card, source: "code" });
  });
  const soonest = [...wallet].sort((a, b) => a.expiresOn.getTime() - b.expiresOn.getTime());
  for (const card of soonest) {
    if (seen.has(card.id) || unusable(card, input.today)) continue;
    seen.add(card.id);
    cards.push({ ...card, source: "store_credit" });
  }
  return { cards, errors };
}
