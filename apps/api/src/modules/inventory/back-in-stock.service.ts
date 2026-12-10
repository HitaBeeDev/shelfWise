import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { EmailQueue } from "../../queues/email.queue.js";

export const NOTIFY_BATCH = 200;

/**
 * Subscriptions are claimed by deleting them with `FOR UPDATE SKIP LOCKED`, so concurrent
 * checks split the list instead of doubling it, in the transaction that queues the emails.
 */
@Injectable()
export class BackInStockService {
  private readonly log = new Logger("BackInStock");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
  ) {}

  async notify(productIds: readonly string[]): Promise<number> {
    let queued = 0;
    for (const productId of [...new Set(productIds)].sort()) {
      for (;;) {
        const claimed = await this.prisma.$transaction(async (tx) => {
          const rows = await tx.$queryRaw<{ subscriptionId: string; userId: string }[]>`
            DELETE FROM back_in_stock_subscriptions
            WHERE id IN (
              SELECT s.id FROM back_in_stock_subscriptions s
              JOIN products p ON p.id = s.product_id
              WHERE s.product_id = ${productId}::uuid AND p.stock > 0 AND p.is_active
              ORDER BY s.created_at, s.id
              LIMIT ${NOTIFY_BATCH}
              FOR UPDATE OF s SKIP LOCKED
            )
            RETURNING id::text AS "subscriptionId", user_id::text AS "userId"`;
          // Throws when Redis is down, so the deletes roll back.
          await this.emails.enqueueBackInStock(rows.map((r) => ({ ...r, productId })));
          return rows.length;
        });
        queued += claimed;
        if (claimed < NOTIFY_BATCH) break;
      }
    }
    if (queued > 0) this.log.log(`${queued} back-in-stock notices queued`);
    return queued;
  }

  async sweep(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT DISTINCT p.id::text FROM products p
      JOIN back_in_stock_subscriptions s ON s.product_id = p.id
      WHERE p.stock > 0 AND p.is_active`;
    return rows.length === 0 ? 0 : this.notify(rows.map((r) => r.id));
  }
}
