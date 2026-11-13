import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { PaymentGateway } from "./payment-gateway.js";

/** A PENDING order this old was abandoned: the customer never finished paying. */
export const PENDING_ORDER_TTL_MS = 24 * 60 * 60 * 1000;
/** Orders handled per run; the rest wait for the next run (every 15 minutes). */
export const EXPIRY_BATCH = 100;

export interface ExpiryRun {
  expired: number;
  /** Still PENDING (Stripe unreachable, …): the next run tries them again. */
  failed: number;
}

/**
 * ★ Abandoned PENDING orders expire after 24 h (CHECKLIST 14.3), and their PaymentIntent
 * is cancelled, so a late payment can't arrive for a dead order. Run by the repeatable
 * `expire-pending-orders` job (PaymentJobs, worker process).
 *
 * Per order, one transaction with the order row locked (`FOR UPDATE`):
 *
 * 1. still PENDING and older than the cutoff? (an authorisation may have won meanwhile)
 * 2. cancel the PaymentIntent at Stripe (`cancelAuthorization`, already cancelled = done),
 * 3. order → EXPIRED.
 *
 * Cancelling **before** EXPIRED, under the lock, makes "EXPIRED" mean "Stripe will never
 * take money for it":
 *
 * - Stripe down → the transaction rolls back, the order stays PENDING, the next run
 *   retries. An EXPIRED order with a live PaymentIntent can't exist.
 * - Authorisation webhook at the same moment → it waits for the lock, then finds EXPIRED
 *   and reserves nothing; the authorisation it reports was already released by the cancel.
 *   (The other way round, the webhook commits first, the order is AUTHORIZED and is left
 *   alone here.)
 * - Stripe's `payment_intent.canceled` echo finds EXPIRED and keeps it (EndedPaymentHandler).
 *
 * Nothing to give back: a PENDING order never reserved stock (that happens at
 * authorisation), and the cart was never emptied.
 */
@Injectable()
export class OrderExpiryService {
  private readonly log = new Logger("OrderExpiry");

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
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

  /** One order, under its row lock. False when it stopped being an abandoned PENDING order. */
  private expire(orderId: string, cutoff: Date): Promise<boolean> {
    return this.prisma.$transaction(
      async (tx) => {
        const [order] = await tx.$queryRaw<
          { status: string; createdAt: Date; stripePaymentIntentId: string | null }[]
        >`
          SELECT status::text AS status, created_at AS "createdAt",
                 stripe_payment_intent_id AS "stripePaymentIntentId"
          FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
        if (!order || order.status !== "PENDING" || order.createdAt >= cutoff) return false;
        // Throws when Stripe can't be reached: everything rolls back, still PENDING.
        if (order.stripePaymentIntentId) {
          await this.gateway.cancelAuthorization(order.stripePaymentIntentId, orderId);
        }
        const expired = await tx.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "EXPIRED" },
        });
        // Can't happen under the lock; if it ever does, roll back rather than guess.
        if (expired.count !== 1) throw new Error(`Order ${orderId} left PENDING under its lock`);
        this.log.log(
          `Order ${orderId} EXPIRED, payment ${order.stripePaymentIntentId ?? "none"} cancelled`,
        );
        return true;
      },
      // The Stripe call runs inside: room for its own retries (StripeGateway: 20 s timeout).
      { maxWait: 10_000, timeout: 90_000 },
    );
  }
}
