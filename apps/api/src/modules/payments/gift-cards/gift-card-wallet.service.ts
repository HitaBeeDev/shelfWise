import { Injectable, NotFoundException } from "@nestjs/common";
import { berlinDate, type GiftCardBalance, type GiftCardWallet } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { hashGiftCardCode } from "./gift-card-codes.js";
import { type CardRow, giftCardStatus, giftCardView } from "./gift-card-status.js";

const UNKNOWN = "We don't know this gift card code.";

const cardSelect = {
  id: true,
  last4: true,
  initialCents: true,
  balanceCents: true,
  deliverOn: true,
  expiresOn: true,
  walletUserId: true,
  addedToWalletAt: true,
} as const;

/** Checking a card's balance and keeping cards in an account's wallet. */
@Injectable()
export class GiftCardWalletService {
  constructor(private readonly prisma: PrismaService) {}

  /** One "unknown" answer whatever the reason, so it's no oracle. */
  async balance(code: string): Promise<GiftCardBalance> {
    const card = await this.prisma.giftCard.findUnique({
      where: { codeHash: hashGiftCardCode(code) },
      select: cardSelect,
    });
    if (!card) throw new NotFoundException(UNKNOWN);
    return giftCardView(card, berlinDate(new Date()));
  }

  async wallet(userId: string): Promise<GiftCardWallet> {
    const today = berlinDate(new Date());
    const cards = await this.prisma.giftCard.findMany({
      where: { walletUserId: userId },
      select: cardSelect,
      orderBy: [{ expiresOn: "asc" }, { id: "asc" }],
    });
    return {
      cards: cards.map((card: CardRow) => ({
        ...giftCardView(card, today),
        id: card.id,
        addedAt: (card.addedToWalletAt ?? new Date()).toISOString(),
      })),
      storeCreditCents: cards
        .filter((card) => giftCardStatus(card, today) === "ACTIVE")
        .reduce((sum, card) => sum + card.balanceCents, 0),
    };
  }

  /**
   * A card in someone else's wallet gets the same "unknown" answer as a wrong code.
   */
  async addToWallet(userId: string, code: string): Promise<GiftCardWallet> {
    const { count } = await this.prisma.giftCard.updateMany({
      where: {
        codeHash: hashGiftCardCode(code),
        OR: [{ walletUserId: null }, { walletUserId: userId }],
      },
      data: { walletUserId: userId, addedToWalletAt: new Date() },
    });
    if (count === 0) throw new NotFoundException(UNKNOWN);
    return this.wallet(userId);
  }

  /** Idempotent; the card keeps its balance. */
  async removeFromWallet(userId: string, id: string): Promise<void> {
    if (!isUuid(id)) return;
    await this.prisma.giftCard.updateMany({
      where: { id, walletUserId: userId },
      data: { walletUserId: null, addedToWalletAt: null },
    });
  }
}
