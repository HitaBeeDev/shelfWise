import type { Prisma } from "../../../generated/prisma/client.js";

type Db = Prisma.TransactionClient;

/*
 * A balance only moves together with a transaction row, with the card rows locked in id
 * order, so two checkouts can't both spend a card's last euro or deadlock.
 */

/**
 * The cards must already be locked in this transaction. A balance that changed under the
 * lock is a bug and rolls everything back.
 */
export async function redeemGiftCards(
  tx: Db,
  orderId: string,
  applied: readonly { card: { id: string }; amountCents: number }[],
): Promise<void> {
  for (const { card, amountCents } of applied) {
    const updated = await tx.$executeRaw`
      UPDATE gift_cards SET balance_cents = balance_cents - ${amountCents}
      WHERE id = ${card.id}::uuid AND balance_cents >= ${amountCents}`;
    if (updated !== 1) throw new Error(`Gift card ${card.id}: balance changed under its lock`);
    await tx.giftCardTransaction.create({
      data: { giftCardId: card.id, orderId, kind: "REDEEM", amountCents: -amountCents },
      select: { id: true },
    });
  }
}

/**
 * Idempotent: releases what was redeemed minus what was already released.
 */
export async function releaseGiftCards(tx: Db, orderId: string): Promise<number> {
  const held = await tx.$queryRaw<{ giftCardId: string; heldCents: number }[]>`
    SELECT gift_card_id::text AS "giftCardId", (-SUM(amount_cents))::int AS "heldCents"
    FROM gift_card_transactions WHERE order_id = ${orderId}::uuid
    GROUP BY gift_card_id HAVING SUM(amount_cents) < 0 ORDER BY gift_card_id`;
  for (const { giftCardId, heldCents } of held) {
    await tx.$executeRaw`
      UPDATE gift_cards SET balance_cents = balance_cents + ${heldCents}
      WHERE id = ${giftCardId}::uuid`;
    await tx.giftCardTransaction.create({
      data: { giftCardId, orderId, kind: "RELEASE", amountCents: heldCents },
      select: { id: true },
    });
  }
  return held.reduce((sum, h) => sum + h.heldCents, 0);
}
