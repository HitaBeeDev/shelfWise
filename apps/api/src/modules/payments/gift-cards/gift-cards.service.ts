import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import {
  addDays,
  berlinDate,
  GIFT_CARD_SCHEDULE_DAYS,
  type GiftCardBalance,
  giftCardDesignSchema,
  giftCardExpiresOn,
  giftCardLast4,
  giftCardPurchaseInputSchema,
  type GiftCardPurchaseResponse,
  type GiftCardWallet,
  simulateDemoPayment,
} from "@shelfwise/shared";
import type { z } from "zod";

import type { RequestUser } from "../../../common/request-user.js";
import { isUuid } from "../../../common/uuid.js";
import { AppConfig } from "../../../config/config.module.js";
import { EmailJobs, giftCardOf } from "../../../mail/email.jobs.js";
import type { MailMessage } from "../../../mail/mail-transport.js";
import { renderGiftCard } from "../../../mail/templates/gift-card.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue } from "../../../queues/email.queue.js";
import { SavedMethodsService } from "../saved-methods.service.js";
import {
  type CardRow,
  generateGiftCardCode,
  giftCardStatus,
  giftCardView,
  hashGiftCardCode,
} from "./gift-card-ledger.js";

type PurchaseInput = z.output<typeof giftCardPurchaseInputSchema>;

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

/**
 * 09:00 in Berlin on `day`, as an instant: the offset is +01:00 in winter and +02:00 in
 * summer, so try both and keep the one Berlin reads as 09.
 */
export function berlinMorning(day: string): Date {
  for (const offset of ["+01:00", "+02:00"]) {
    const instant = new Date(`${day}T09:00:00${offset}`);
    const hour = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Berlin",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(instant);
    if (hour === "09") return instant;
  }
  return new Date(`${day}T08:00:00Z`);
}

/**
 * ★ Gift cards (CHECKLIST 25.8): buy (demo payment), deliver by email on a chosen day,
 * check a balance, keep cards in the account as store credit. Spending them happens at
 * checkout (CheckoutService → gift-card-ledger), and an order that ends unpaid or refunded
 * gives the money back (transitionOrder → releaseGiftCards).
 */
@Injectable()
export class GiftCardsService implements OnModuleInit {
  private readonly log = new Logger("GiftCards");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
    private readonly emailJobs: EmailJobs,
    private readonly savedMethods: SavedMethodsService,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.giftCard, (data) => this.deliveryEmail(giftCardOf(data)));
  }

  /**
   * Buys a card: the demo provider takes the payment (no PaymentIntent: nothing to reserve
   * or capture later), then the card and its ISSUE row are written together and the
   * email is queued for the delivery day. The code is returned once, for the receipt.
   */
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
    const payment = input.payment;
    if (payment.method === "gift_card") {
      throw new BadRequestException("A gift card can't be paid with a gift card.");
    }

    let label: string;
    if (payment.method === "saved") {
      if (!user) throw new UnauthorizedException("Sign in to pay with a saved method.");
      label = (await this.savedMethods.get(user.id, payment.savedMethodId)).label;
    } else {
      const outcome = simulateDemoPayment(payment, input.amountCents);
      if (outcome.status === "requires_action") {
        return { status: "requires_action", message: null, card: null };
      }
      if (outcome.status === "failed") {
        return { status: "failed", message: outcome.message, card: null };
      }
      label = outcome.label;
      if ("save" in payment && payment.save && user && outcome.savable) {
        await this.savedMethods.save(user.id, outcome.savable).catch((error: unknown) => {
          this.log.warn(`Payment method not saved: ${String(error)}`);
        });
      }
    }

    const code = generateGiftCardCode();
    const card = await this.prisma.$transaction(async (tx) => {
      const created = await tx.giftCard.create({
        data: {
          codeHash: hashGiftCardCode(code),
          last4: giftCardLast4(code),
          initialCents: input.amountCents,
          balanceCents: input.amountCents,
          purchaserUserId: user?.id ?? null,
          purchaserEmail: input.purchaserEmail,
          recipientName: input.recipientName,
          recipientEmail: input.recipientEmail,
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

    const sendAt =
      input.deliverOn === today ? Date.now() : berlinMorning(input.deliverOn).getTime();
    await this.emails
      .enqueueGiftCard({ giftCardId: card.id, code }, sendAt - Date.now())
      .catch((error: unknown) => {
        // The card exists and works; the buyer has the code on the receipt.
        this.log.error(`Gift card ${card.id}: delivery email not queued: ${String(error)}`);
      });
    this.log.log(`Gift card ${card.id} bought (${input.amountCents} cents, ${input.deliverOn})`);
    return {
      status: "succeeded",
      message: null,
      card: {
        giftCardId: card.id,
        code,
        amountCents: input.amountCents,
        deliverOn: input.deliverOn,
        recipientEmail: input.recipientEmail,
        paymentLabel: label,
        design: input.design,
      },
    };
  }

  /** Balance by code. The same answer for "unknown" whatever the reason (no oracle). */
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
   * Puts a card into the account (its balance becomes store credit). A card in someone
   * else's wallet can't be taken over: the same "unknown" answer as a wrong code.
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

  /** Idempotent; the card keeps its balance and can be added again with its code. */
  async removeFromWallet(userId: string, id: string): Promise<void> {
    if (!isUuid(id)) return;
    await this.prisma.giftCard.updateMany({
      where: { id, walletUserId: userId },
      data: { walletUserId: null, addedToWalletAt: null },
    });
  }

  /** The delivery email, composed when the delayed job runs (worker). Sent once. */
  async deliveryEmail(job: { giftCardId: string; code: string }): Promise<MailMessage | null> {
    const card = await this.prisma.giftCard.findUnique({
      where: { id: job.giftCardId },
      select: {
        recipientName: true,
        recipientEmail: true,
        senderName: true,
        message: true,
        design: true,
        initialCents: true,
        expiresOn: true,
        deliveredAt: true,
      },
    });
    // Sent again on a retry: the idempotency key keeps it to one email at the provider.
    if (!card) return null;
    const email = await renderGiftCard({
      recipientName: card.recipientName,
      senderName: card.senderName,
      message: card.message,
      design: giftCardDesignSchema.catch("classic").parse(card.design),
      amountCents: card.initialCents,
      code: job.code,
      expiresOn: card.expiresOn.toISOString().slice(0, 10),
      shopUrl: this.config.env.WEB_ORIGIN[0]!,
    });
    await this.prisma.giftCard.update({
      where: { id: job.giftCardId },
      data: { deliveredAt: new Date() },
      select: { id: true },
    });
    return { to: card.recipientEmail, ...email, idempotencyKey: `gift-card/${job.giftCardId}` };
  }
}
