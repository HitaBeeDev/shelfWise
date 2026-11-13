import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { Prisma } from "../../generated/prisma/client.js";
import { EmailJobs, productIdOf } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderAdminLowStock } from "../../mail/templates/admin-low-stock.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue } from "../../queues/email.queue.js";
import { AdminEvents } from "../events/admin-events.js";

/** Products a sweep checks at most; the rest wait for the next hour. */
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
 * ★ Low-stock alerts, one per crossing (CHECKLIST 15). Runs in the worker (the
 * `inventory` queue: a check after every stock change, and an hourly sweep).
 *
 * The state is `products.low_stock_alerted_at`, so any number of checks, in any order,
 * concurrent or repeated, alert once per crossing:
 *
 * - **Re-arm**: stock above the threshold → cleared (a restock or a raised stock edit).
 * - **Claim**: stock at or below the threshold and not alerted → set, with a conditional
 *   UPDATE; only one check can win it. In the same transaction the admin email is
 *   queued (job id = book + claim time, so the same crossing is one email); if Redis
 *   is down the claim rolls back and the job's retry (or the sweep) alerts later.
 * - After commit: the `stock.low` admin event (validated and logged until the Phase 17
 *   Socket.IO transport, then pushed live from the worker via the Redis emitter).
 *
 * Deactivated books never alert: they aren't sold.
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

  /** Checks these books; returns the ones that alerted now. */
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
        // Throws when Redis is down: the claim rolls back, so the alert isn't lost.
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
   * The backstop: every book whose alert state disagrees with its stock (a check that
   * was never queued), checked now.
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
   * The admin email, with the book's numbers as they are now. Nothing when it was
   * restocked above the threshold before the email went out.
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
