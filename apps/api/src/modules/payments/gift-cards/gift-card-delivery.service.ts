import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { giftCardDesignSchema } from "@shelfwise/shared";

import { AppConfig } from "../../../config/config.module.js";
import { EmailJobs } from "../../../mail/email.jobs.js";
import { giftCardOf } from "../../../mail/email-job-payload.js";
import type { MailMessage } from "../../../mail/mail-transport.js";
import { renderGiftCard } from "../../../mail/templates/gift-card.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmailQueue } from "../../../queues/email.queue.js";
import { EMAIL_JOBS } from "../../../queues/email-job.js";

/**
 * The offset is +01:00 in winter and +02:00 in summer, so try both and keep the one Berlin
 * reads as 09:00.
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

/** Emails the card to its recipient on the chosen day, at 09:00 Berlin time. */
@Injectable()
export class GiftCardDeliveryService implements OnModuleInit {
  private readonly log = new Logger("GiftCards");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.giftCard, (data) => this.deliveryEmail(giftCardOf(data)));
  }

  async schedule(giftCardId: string, code: string, deliverOn: string, today: string) {
    const sendAt = deliverOn === today ? Date.now() : berlinMorning(deliverOn).getTime();
    await this.emails
      .enqueueGiftCard({ giftCardId, code }, sendAt - Date.now())
      .catch((error: unknown) => {
        // The card works anyway; the buyer has the code on the receipt.
        this.log.error(`Gift card ${giftCardId}: delivery email not queued: ${String(error)}`);
      });
  }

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
    // On a retry, the idempotency key keeps it to one email at the provider.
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
