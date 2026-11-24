import { Injectable, Logger } from "@nestjs/common";
import { cacheTags, type OrderStatus } from "@shelfwise/shared";
import type Stripe from "stripe";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { InventoryQueue } from "../../queues/inventory.queue.js";
import { transitionOrder } from "../orders/transition-order.js";
import { due } from "./authorization.js";
import type { AfterCommit } from "./payment-events.service.js";
import { refundOutcome } from "./refund.js";
import { restockOrder } from "./restock.js";

type Tx = Prisma.TransactionClient;

/**
 * ★ `charge.refunded` (CHECKLIST 14.2), inside the event's transaction. The event carries a
 * Charge; its order is found by the Charge's PaymentIntent (`orders.stripe_payment_intent_id`,
 * unique), row locked. `refundOutcome()` decides: REFUNDED with or without restocking,
 * or nothing. The status change under the lock makes the restock happen once.
 */
@Injectable()
export class RefundedPaymentHandler {
  private readonly log = new Logger("PaymentRefunded");

  constructor(
    private readonly cache: CacheInvalidationService,
    private readonly inventory: InventoryQueue,
  ) {}

  async work(tx: Tx, event: Stripe.Event): Promise<AfterCommit | void> {
    const charge = event.data.object as Stripe.Charge;
    const paymentIntentId =
      typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    if (!paymentIntentId) {
      this.log.error(`${event.id}: charge ${charge.id} has no PaymentIntent`);
      return;
    }
    const [order] = await tx.$queryRaw<
      {
        id: string;
        status: OrderStatus;
        totalCents: number;
        giftCardCents: number;
        currency: string;
      }[]
    >`
      SELECT id::text, status::text AS status, total_cents AS "totalCents",
             gift_card_cents AS "giftCardCents", currency
      FROM orders WHERE stripe_payment_intent_id = ${paymentIntentId} FOR UPDATE`;
    if (!order) {
      this.log.error(`${event.id}: no order for PaymentIntent ${paymentIntentId}`);
      return;
    }
    if (charge.currency !== "eur" || order.currency !== "EUR") {
      this.log.error(`${event.id}: order ${order.id}: refund in ${charge.currency}`);
      return;
    }
    // Full: Stripe's own flag, and every cent that was charged given back (the gift card
    // part goes back to the cards in transitionOrder).
    const full = charge.refunded && charge.amount_refunded >= due(order);
    const outcome = refundOutcome(order.status, full);
    if (outcome.action === "none") {
      this.log.log(`${event.id}: order ${order.id} (${order.status}): ${outcome.note}`);
      return;
    }
    await transitionOrder(tx, order.id, order.status, "REFUNDED");
    this.log.log(`${event.id}: order ${order.id} ${outcome.note}`);
    if (!outcome.restock) return;
    const books = await restockOrder(tx, order.id);
    const tags = [cacheTags.books, ...books.map((b) => cacheTags.book(b.slug))];
    return async () => {
      // Neither throws; stock went up, so a low-stock alert may re-arm.
      await this.cache.invalidate(tags);
      await this.inventory.enqueueStockCheck(books.map((b) => b.id));
    };
  }
}
