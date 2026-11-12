import { Injectable, Logger } from "@nestjs/common";
import { cacheTags } from "@shelfwise/shared";
import type Stripe from "stripe";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { AfterCommit } from "./payment-events.service.js";
import { reservedQuantities } from "./reservation.js";

type Tx = Prisma.TransactionClient;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface LockedOrder {
  status: string;
  stripePaymentIntentId: string | null;
}

/**
 * ★ A payment that failed or was cancelled (CHECKLIST 14.2), inside the event's
 * transaction (PaymentEventsService.processOnce).
 *
 * `payment_intent.payment_failed`: a declined card or a failed 3-D Secure check. Stripe
 * keeps the PaymentIntent open for another try on the same page, so the order stays
 * PENDING; nothing was reserved yet. Only logged.
 *
 * `payment_intent.canceled`: the payment is over.
 * - PENDING → CANCELLED (PAYMENT_FAILED). Nothing was reserved.
 * - AUTHORIZED → CANCELLED (PAYMENT_FAILED), and the reserved copies go back on the
 *   shelf: the authorisation lapsed (~7 days uncaptured) or was cancelled by hand. The
 *   status change under the order's row lock makes the release happen exactly once.
 * - CANCELLED / EXPIRED: our own cancellation coming back (sold out, expiry); its reason
 *   is kept. PAID or later: Stripe can't cancel a captured payment; logged.
 */
@Injectable()
export class EndedPaymentHandler {
  private readonly log = new Logger("PaymentEnded");

  constructor(private readonly cache: CacheInvalidationService) {}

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

    await tx.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED", cancelReason: "PAYMENT_FAILED" },
      select: { id: true },
    });
    if (order.status === "PENDING") {
      this.log.log(
        `${event.id}: order ${order.id} CANCELLED (payment cancelled before authorisation)`,
      );
      return;
    }

    // AUTHORIZED: give the reserved copies back, in id order like the reservation.
    const lines = await tx.orderItem.findMany({
      where: { orderId: order.id },
      select: { productId: true, quantity: true },
    });
    const slugs: string[] = [];
    for (const { productId, quantity } of reservedQuantities(lines)) {
      const [row] = await tx.$queryRaw<{ slug: string }[]>`
        UPDATE products SET stock = stock + ${quantity}, updated_at = now()
        WHERE id = ${productId}::uuid RETURNING slug`;
      if (row) slugs.push(row.slug);
    }
    this.log.warn(
      `${event.id}: order ${order.id} CANCELLED after authorisation; ${slugs.length} books back in stock`,
    );
    const tags = [cacheTags.books, ...slugs.map((slug) => cacheTags.book(slug))];
    return () => this.cache.invalidate(tags);
  }

  /** The order of this PaymentIntent, row locked; null (logged) when there is none. */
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
