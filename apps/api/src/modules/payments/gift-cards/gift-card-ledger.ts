import { createHash, randomInt } from "node:crypto";

import { GIFT_CARD_ALPHABET, type GiftCardStatus, normalizeGiftCardCode } from "@shelfwise/shared";

import { Prisma } from "../../../generated/prisma/client.js";

type Db = Prisma.TransactionClient;

/*
 * ★ The gift card ledger (CHECKLIST 25.8). A card's balance only moves together with a
 * `gift_card_transactions` row, inside the caller's transaction, with the card rows
 * locked in id order (two checkouts spending the same card can't both take its last euro,
 * and can't deadlock). The balance is always the sum of the card's rows.
 */

/** The database keeps only this: a leaked table gives no spendable code. */
export const hashGiftCardCode = (code: string) =>
  createHash("sha256").update(normalizeGiftCardCode(code)).digest("hex");

/** `SWGC-XXXX-XXXX-XXXX`, 12 characters from a 31-letter alphabet: ~59 bits, CSPRNG. */
export function generateGiftCardCode(): string {
  const groups = Array.from({ length: 3 }, () =>
    Array.from({ length: 4 }, () => GIFT_CARD_ALPHABET[randomInt(GIFT_CARD_ALPHABET.length)]).join(
      "",
    ),
  );
  return `SWGC-${groups.join("-")}`;
}

export interface CardRow {
  id: string;
  last4: string;
  initialCents: number;
  balanceCents: number;
  deliverOn: Date;
  expiresOn: Date;
  walletUserId: string | null;
  addedToWalletAt: Date | null;
}

const day = (date: Date) => date.toISOString().slice(0, 10);

/** What a card is on the Berlin day `today` (pure). */
export function giftCardStatus(
  card: Pick<CardRow, "balanceCents" | "deliverOn" | "expiresOn">,
  today: string,
): GiftCardStatus {
  if (day(card.deliverOn) > today) return "SCHEDULED";
  if (day(card.expiresOn) < today) return "EXPIRED";
  if (card.balanceCents === 0) return "USED_UP";
  return "ACTIVE";
}

export const giftCardView = (card: CardRow, today: string) => ({
  last4: card.last4,
  status: giftCardStatus(card, today),
  initialCents: card.initialCents,
  balanceCents: card.balanceCents,
  expiresOn: day(card.expiresOn),
});

const COLUMNS = Prisma.sql`id::text, last4, initial_cents AS "initialCents",
  balance_cents AS "balanceCents", deliver_on AS "deliverOn", expires_on AS "expiresOn",
  wallet_user_id::text AS "walletUserId", added_to_wallet_at AS "addedToWalletAt"`;

/**
 * The cards behind these codes and (optionally) the account's wallet, in the order they
 * are spent: the typed codes first, then the wallet cards that expire soonest. `lock`:
 * row locks, in id order, for a transaction that will spend them.
 */
export async function resolveGiftCards(
  db: Db,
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

function unusable(card: CardRow, today: string): string | null {
  switch (giftCardStatus(card, today)) {
    case "SCHEDULED":
      return `This gift card can be used from ${day(card.deliverOn)}.`;
    case "EXPIRED":
      return `This gift card expired on ${day(card.expiresOn)}.`;
    case "USED_UP":
      return "This gift card has no balance left.";
    case "ACTIVE":
      return null;
  }
}

/**
 * Takes `amountCents` from each card for this order (the cards are locked by
 * `resolveGiftCards(…, lock: true)` in the same transaction). The conditional update must
 * hit its row: a balance that changed under the lock is a bug, and rolls everything back.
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
 * ★ Gives an order's gift card money back (it expired, was cancelled or refunded): what
 * its REDEEM rows took minus what was released already, so a second call does nothing.
 * Runs inside `transitionOrder()`, in the transaction that ends the order.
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
