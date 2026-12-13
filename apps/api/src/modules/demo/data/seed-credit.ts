import { berlinDate, DEMO_ACCOUNTS, giftCardExpiresOn, giftCardLast4 } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import {
  generateGiftCardCode,
  hashGiftCardCode,
} from "../../payments/gift-cards/gift-card-codes.js";
import { dateOnly, daysBefore } from "./demo-days.js";

const CREDIT_CENTS = 5_000;

/** A normal gift card in the visitor's wallet, with its ledger entry. */
export async function seedCredit(tx: Prisma.TransactionClient, userId: string, now: Date) {
  const { email, name } = DEMO_ACCOUNTS.guest;
  const code = generateGiftCardCode();
  const bought = daysBefore(now, 20);
  await tx.giftCard.create({
    data: {
      codeHash: hashGiftCardCode(code),
      last4: giftCardLast4(code),
      initialCents: CREDIT_CENTS,
      balanceCents: CREDIT_CENTS,
      purchaserUserId: userId,
      purchaserEmail: email,
      recipientName: name,
      recipientEmail: email,
      senderName: "Shelfwise",
      message: "Simulated credit for exploring the demo.",
      deliverOn: dateOnly(bought),
      deliveredAt: bought,
      expiresOn: new Date(`${giftCardExpiresOn(berlinDate(bought))}T00:00:00Z`),
      paymentLabel: "Demo credit",
      walletUserId: userId,
      addedToWalletAt: bought,
      createdAt: bought,
      transactions: { create: { kind: "ISSUE", amountCents: CREDIT_CENTS, createdAt: bought } },
    },
    select: { id: true },
  });
}
