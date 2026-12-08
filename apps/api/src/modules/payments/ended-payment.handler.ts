import { Injectable, Logger } from "@nestjs/common";
import { cacheTags, type OrderStatus } from "@shelfwise/shared";
import type Stripe from "stripe";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { InventoryQueue } from "../../queues/inventory.queue.js";
import { transitionOrder } from "../orders/transition-order.js";
import type { AfterCommit } from "./payment-events.service.js";
import { restockOrder } from "./restock.js";

type Tx = Prisma.TransactionClient;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface LockedOrder {
  status: OrderStatus;
  stripePaymentIntentId: string | null;
}

/**
 * `payment_failed` is only logged: Stripe keeps the PaymentIntent open for another try,
 * so the order stays PENDING. `canceled` ends the payment; an AUTHORIZED order's copies go
 * back on the shelf, exactly once because the status change happens under the row lock.
 * CANCELLED or EXPIRED orders are our own cancellation echoing back and keep their reason.
 */
@Injectable()
export class EndedPaymentHandler {
  private readonly log = new Logger("PaymentEnded");

  constructor(
    private readonly cache: CacheInvalidationService,
    private readonly inventory: InventoryQueue,
  ) {}

  async failed(tx: Tx, event: Stripe.Event): Promise<void> {
    const intent = event.data.object as Stripe.PaymentIntent;
    const order = await this.lockOrder(tx, event, intent);
    if (!order) return;
    const reason = intent.last_payment_error?.decline_code ?? intent.last_payment_error?.code;
    this.log.log(
      `${event.id}: payment for order ${order.id} failed (${reason ?? "no reason"}); stays ${order.status}`,
    );
  }

  async canceled(tx: Tx, event: Stripe.Event): Promise<AfterCommit | void> {
    const intent = event.data.object as Stripe.PaymentIntent;
    const order = await this.lockOrder(tx, event, intent);
    if (!order) return;
    if (order.status === "CANCELLED" || order.status === "EXPIRED") return; // ours, echoed
    if (order.status !== "PENDING" && order.status !== "AUTHORIZED") {
      this.log.error(
        `${event.id}: order ${order.id} is ${order.status}, its payment can't be cancelled`,
      );
      return;
    }

    await transitionOrder(tx, order.id, order.status, "CANCELLED", {
      cancelReason: "PAYMENT_FAILED",
    });
    if (order.status === "PENDING") {
      this.log.log(
        `${event.id}: order ${order.id} CANCELLED (payment cancelled before authorisation)`,
      );
      return;
    }

    const books = await restockOrder(tx, order.id);
    this.log.warn(
      `${event.id}: order ${order.id} CANCELLED after authorisation; ${books.length} books back in stock`,
    );
    const tags = [cacheTags.books, ...books.map((b) => cacheTags.book(b.slug))];
    return async () => {
      // Stock went up, so a low-stock alert may re-arm.
      await this.cache.invalidate(tags);
      await this.inventory.enqueueStockCheck(books.map((b) => b.id));
    };
  }

  private async lockOrder(
    tx: Tx,
    event: Stripe.Event,
    intent: Stripe.PaymentIntent,
  ): Promise<(LockedOrder & { id: string }) | null> {
    const orderId = intent.metadata?.orderId;
    if (!orderId || !UUID.test(orderId)) {
      this.log.error(`${event.id}: PaymentIntent ${intent.id} has no valid metadata.orderId`);
      return null;
    }
    const [order] = await tx.$queryRaw<LockedOrder[]>`
      SELECT status::text AS status, stripe_payment_intent_id AS "stripePaymentIntentId"
      FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    if (!order) {
      this.log.error(`${event.id}: no order ${orderId} for PaymentIntent ${intent.id}`);
      return null;
    }
    if (order.stripePaymentIntentId !== intent.id) {
      this.log.error(`${event.id}: PaymentIntent ${intent.id} is not order ${orderId}'s`);
      return null;
    }
    return { ...order, id: orderId };
  }
}
