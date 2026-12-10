import { Injectable, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../../config/config.module.js";
import { EmailJobs } from "../../../mail/email.jobs.js";
import { backInStockOf } from "../../../mail/email-job-payload.js";
import type { MailMessage } from "../../../mail/mail-transport.js";
import { renderBackInStock } from "../../../mail/templates/back-in-stock.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { type BackInStockEmailJob, EMAIL_JOBS } from "../../../queues/email-job.js";

/** If the book sells out again before sending, the subscription is put back. */
@Injectable()
export class BackInStockEmails implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.backInStock, (d) => this.noticeEmail(backInStockOf(d)));
  }

  async noticeEmail({
    userId,
    productId,
    subscriptionId,
  }: BackInStockEmailJob): Promise<MailMessage | null> {
    const [user, book] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, name: true } }),
      this.prisma.product.findUnique({
        where: { id: productId },
        select: {
          slug: true,
          title: true,
          authorNames: true,
          priceCents: true,
          stock: true,
          isActive: true,
        },
      }),
    ]);
    if (!user || !book || !book.isActive) return null;
    if (book.stock === 0) {
      await this.prisma.backInStockSubscription.createMany({
        data: { userId, productId },
        skipDuplicates: true,
      });
      return null;
    }
    const origin = this.config.env.WEB_ORIGIN[0]!;
    const email = await renderBackInStock({
      name: user.name,
      book,
      bookUrl: `${origin}/book/${encodeURIComponent(book.slug)}`,
    });
    return { to: user.email, ...email, idempotencyKey: `back-in-stock/${subscriptionId}` };
  }
}
