import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import {
  addDays,
  berlinDate,
  DEMO_ACCOUNTS,
  GIFT_CARD_SCHEDULE_DAYS,
  giftCardExpiresOn,
  giftCardLast4,
  type giftCardPurchaseInputSchema,
  type GiftCardPurchaseResponse,
} from "@shelfwise/shared";
import type { z } from "zod";

import type { RequestUser } from "../../../common/request-user.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { SavedMethodsService } from "../saved-methods.service.js";
import { generateGiftCardCode, hashGiftCardCode } from "./gift-card-codes.js";
import { GiftCardDeliveryService } from "./gift-card-delivery.service.js";
import { payForGiftCard } from "./gift-card-payment.js";

type PurchaseInput = z.output<typeof giftCardPurchaseInputSchema>;

/**
 * Buying a card. Spending happens at checkout, and an order that ends unpaid or refunded
 * gives the money back through transitionOrder. The code is returned once, for the receipt.
 */
@Injectable()
export class GiftCardPurchaseService {
  private readonly log = new Logger("GiftCards");

  constructor(
    private readonly prisma: PrismaService,
    private readonly savedMethods: SavedMethodsService,
    private readonly delivery: GiftCardDeliveryService,
  ) {}

  async purchase(
    user: RequestUser | null,
    input: PurchaseInput,
  ): Promise<GiftCardPurchaseResponse> {
    const today = berlinDate(new Date());
    if (input.deliverOn < today || input.deliverOn > addDays(today, GIFT_CARD_SCHEDULE_DAYS)) {
      throw new BadRequestException(
        `Pick a delivery day between today and ${GIFT_CARD_SCHEDULE_DAYS} days from now.`,
      );
    }
    const paid = await payForGiftCard(user, input, this.savedMethods, this.log);
    if (!("label" in paid)) return paid;
    const { label } = paid;

    // A demo visitor can't email a stranger, so their card goes to the demo address.
    const recipientEmail = user?.demo ? DEMO_ACCOUNTS.guest.email : input.recipientEmail;
    const code = generateGiftCardCode();
    const card = await this.prisma.$transaction(async (tx) => {
      const created = await tx.giftCard.create({
        data: {
          codeHash: hashGiftCardCode(code),
          last4: giftCardLast4(code),
          initialCents: input.amountCents,
          balanceCents: input.amountCents,
          purchaserUserId: user?.id ?? null,
          purchaserEmail: user?.demo ? DEMO_ACCOUNTS.guest.email : input.purchaserEmail,
          recipientName: input.recipientName,
          recipientEmail,
          senderName: input.senderName,
          message: input.message || null,
          design: input.design,
          deliverOn: new Date(`${input.deliverOn}T00:00:00Z`),
          expiresOn: new Date(`${giftCardExpiresOn(today)}T00:00:00Z`),
          paymentLabel: label,
        },
        select: { id: true },
      });
      await tx.giftCardTransaction.create({
        data: { giftCardId: created.id, kind: "ISSUE", amountCents: input.amountCents },
        select: { id: true },
      });
      return created;
    });

    await this.delivery.schedule(card.id, code, input.deliverOn, today);
    this.log.log(`Gift card ${card.id} bought (${input.amountCents} cents, ${input.deliverOn})`);
    return {
      status: "succeeded",
      message: null,
      card: {
        giftCardId: card.id,
        code,
        amountCents: input.amountCents,
        deliverOn: input.deliverOn,
        recipientEmail,
        paymentLabel: label,
        design: input.design,
      },
    };
  }
}
