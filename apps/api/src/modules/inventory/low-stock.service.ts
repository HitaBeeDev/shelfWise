import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { Prisma } from "../../generated/prisma/client.js";
import { EmailJobs, productIdOf } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderAdminLowStock } from "../../mail/templates/admin-low-stock.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue } from "../../queues/email.queue.js";
import { AdminEvents } from "../events/admin-events.js";

export const SWEEP_BATCH = 500;

export interface LowStockAlert {
  id: string;
  slug: string;
  title: string;
  stock: number;
  threshold: number;
  alertedAt: Date;
}

/**
 * One alert per threshold crossing however many checks run, concurrently or repeated:
 * `low_stock_alerted_at` is claimed with a conditional UPDATE in the transaction that
 * queues the email, and cleared again once stock rises above the threshold.
 */
@Injectable()
export class LowStockService implements OnModuleInit {
  private readonly log = new Logger("LowStock");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
    private readonly emailJobs: EmailJobs,
    private readonly events: AdminEvents,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.adminLowStock, (d) => this.alertEmail(productIdOf(d)));
  }

  async check(productIds: readonly string[]): Promise<LowStockAlert[]> {
    const alerts: LowStockAlert[] = [];
    for (const id of [...new Set(productIds)].sort()) {
      await this.prisma.$executeRaw`
        UPDATE products SET low_stock_alerted_at = NULL
        WHERE id = ${id}::uuid AND low_stock_alerted_at IS NOT NULL
          AND stock > low_stock_threshold`;
      const alert = await this.prisma.$transaction(async (tx) => {
        const [row] = await tx.$queryRaw<LowStockAlert[]>`
          UPDATE products SET low_stock_alerted_at = now()
          WHERE id = ${id}::uuid AND low_stock_alerted_at IS NULL AND is_active
            AND stock <= low_stock_threshold
          RETURNING id::text, slug, title, stock, low_stock_threshold::int AS threshold,
                    low_stock_alerted_at AS "alertedAt"`;
        if (!row) return null;
        // Throws when Redis is down, rolling the claim back so the alert isn't lost.
        await this.emails.enqueueForProduct(
          EMAIL_JOBS.adminLowStock,
          row.id,
          String(row.alertedAt.getTime()),
        );
        return row;
      });
      if (!alert) continue;
      alerts.push(alert);
      this.log.warn(`${alert.title}: ${alert.stock} left (threshold ${alert.threshold})`);
      await this.events
        .publish({
          name: "stock.low",
          payload: {
            productId: alert.id,
            slug: alert.slug,
            title: alert.title,
            stock: alert.stock,
            threshold: alert.threshold,
            at: alert.alertedAt.toISOString(),
          },
        })
        .catch((error: unknown) => this.log.error(`stock.low not published: ${String(error)}`));
    }
    return alerts;
  }

  /**
   */
  async sweep(): Promise<LowStockAlert[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id::text FROM products
      WHERE (low_stock_alerted_at IS NULL AND is_active AND stock <= low_stock_threshold)
         OR (low_stock_alerted_at IS NOT NULL AND stock > low_stock_threshold)
      ORDER BY id LIMIT ${Prisma.raw(String(SWEEP_BATCH))}`;
    return rows.length === 0 ? [] : this.check(rows.map((r) => r.id));
  }

  /**
   * Nothing if it was restocked before the email went out.
   */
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
