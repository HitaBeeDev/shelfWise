import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { OrderTransactions } from "../events/order-transactions.js";
import { transitionOrder } from "../orders/transition-order.js";
import { PaymentGateway } from "./payment-gateway.js";

export const PENDING_ORDER_TTL_MS = 24 * 60 * 60 * 1000;
export const EXPIRY_BATCH = 100;

export interface ExpiryRun {
  expired: number;
  failed: number;
}

/**
 * The PaymentIntent is cancelled before the order becomes EXPIRED, under the row lock, so
 * EXPIRED always means Stripe will never take money for it: if Stripe is down the whole
 * transaction rolls back and the next run retries. An authorisation webhook arriving at
 * the same moment waits for the lock, finds EXPIRED and reserves nothing.
 */
@Injectable()
export class OrderExpiryService {
  private readonly log = new Logger("OrderExpiry");

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
    private readonly transactions: OrderTransactions,
  ) {}

  async expireAbandoned(now: Date = new Date()): Promise<ExpiryRun> {
    const cutoff = new Date(now.getTime() - PENDING_ORDER_TTL_MS);
    const candidates = await this.prisma.order.findMany({
      where: { status: "PENDING", createdAt: { lt: cutoff } },
      select: { id: true },
      orderBy: { createdAt: "asc" },
      take: EXPIRY_BATCH,
    });
    const run: ExpiryRun = { expired: 0, failed: 0 };
    for (const { id } of candidates) {
      try {
        if (await this.expire(id, cutoff)) run.expired++;
      } catch (error) {
        run.failed++;
        const reason = error instanceof Error ? error.message : String(error);
        this.log.error(`Order ${id} not expired, stays PENDING for the next run: ${reason}`);
      }
    }
    if (candidates.length > 0) {
      this.log.log(`Expired ${run.expired} abandoned orders, ${run.failed} left for the next run`);
    }
    return run;
  }

  /** False when it stopped being an abandoned PENDING order. */
  private expire(orderId: string, cutoff: Date): Promise<boolean> {
    return this.transactions.run(
      async (tx) => {
        const [order] = await tx.$queryRaw<
          { status: string; createdAt: Date; stripePaymentIntentId: string | null }[]
        >`
          SELECT status::text AS status, created_at AS "createdAt",
                 stripe_payment_intent_id AS "stripePaymentIntentId"
          FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
        if (!order || order.status !== "PENDING" || order.createdAt >= cutoff) return false;
        // Throws when Stripe can't be reached, rolling everything back.
        if (order.stripePaymentIntentId) {
          await this.gateway.cancelAuthorization(order.stripePaymentIntentId, orderId);
        }
        await transitionOrder(tx, orderId, "PENDING", "EXPIRED");
        this.log.log(
          `Order ${orderId} EXPIRED, payment ${order.stripePaymentIntentId ?? "none"} cancelled`,
        );
        return true;
      },
      // Leaves room for StripeGateway's own retries.
      { maxWait: 10_000, timeout: 90_000 },
    );
  }
}
