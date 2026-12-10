import { Injectable, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../../config/config.module.js";
import { EmailJobs } from "../../../mail/email.jobs.js";
import { productIdOf } from "../../../mail/email-job-payload.js";
import type { MailMessage } from "../../../mail/mail-transport.js";
import { renderAdminLowStock } from "../../../mail/templates/admin-low-stock.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EMAIL_JOBS } from "../../../queues/email-job.js";

/** The admin's low-stock email. */
@Injectable()
export class LowStockEmails implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.adminLowStock, (d) => this.alertEmail(productIdOf(d)));
  }

  /** Nothing if it was restocked before the email went out. */
  async alertEmail(productId: string): Promise<MailMessage | null> {
    const book = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        title: true,
        authorNames: true,
        isbn: true,
        stock: true,
        lowStockThreshold: true,
        lowStockAlertedAt: true,
      },
    });
    if (!book?.lowStockAlertedAt || book.stock > book.lowStockThreshold) return null;
    const { env } = this.config;
    const email = await renderAdminLowStock({
      book: { ...book, threshold: book.lowStockThreshold },
      adminUrl: `${env.WEB_ORIGIN[0]!}/admin/books/${encodeURIComponent(productId)}`,
    });
    return {
      to: env.ADMIN_EMAIL,
      ...email,
      idempotencyKey: `admin-low-stock/${productId}/${book.lowStockAlertedAt.getTime()}`,
    };
  }
}
