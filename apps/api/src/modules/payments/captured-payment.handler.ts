import { Injectable, Logger } from "@nestjs/common";
import type Stripe from "stripe";

import type { Prisma } from "../../generated/prisma/client.js";
import { EMAIL_JOBS, EmailQueue } from "../../queues/email.queue.js";
import { AdminEvents } from "../events/admin-events.js";
import { transitionOrder } from "../orders/transition-order.js";
import { captureMismatch } from "./authorization.js";
import type { AfterCommit } from "./payment-events.service.js";

type Tx = Prisma.TransactionClient;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAID_OR_LATER = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * `payment_intent.succeeded`. Only an AUTHORIZED order becomes PAID, because only its stock
 * is reserved. A capture on a PENDING, CANCELLED or EXPIRED order means money was taken
 * outside the shop's flow (e.g. in the Stripe Dashboard): logged for the admin, never PAID.
 */
@Injectable()
export class CapturedPaymentHandler {
  private readonly log = new Logger("PaymentCaptured");

  constructor(
    private readonly emails: EmailQueue,
    private readonly events: AdminEvents,
  ) {}

  async work(tx: Tx, event: Stripe.Event): Promise<AfterCommit | void> {
    const intent = event.data.object as Stripe.PaymentIntent;
    const orderId = intent.metadata?.orderId;
    if (!orderId || !UUID.test(orderId)) {
      this.log.error(`${event.id}: PaymentIntent ${intent.id} has no valid metadata.orderId`);
      return;
    }
    const [order] = await tx.$queryRaw<
      {
        status: string;
        number: string;
        totalCents: number;
        giftCardCents: number;
        currency: string;
        stripePaymentIntentId: string | null;
      }[]
    >`
      SELECT status::text AS status, number, total_cents AS "totalCents",
             gift_card_cents AS "giftCardCents", currency,
             stripe_payment_intent_id AS "stripePaymentIntentId"
      FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    if (!order) {
      this.log.error(`${event.id}: no order ${orderId} for PaymentIntent ${intent.id}`);
      return;
    }
    const mismatch = captureMismatch(order, {
      id: intent.id,
      status: intent.status,
      currency: intent.currency,
      amountReceived: intent.amount_received,
    });
    if (mismatch) {
      this.log.error(`${event.id}: order ${orderId} not marked paid: ${mismatch}`);
      return;
    }
    if (PAID_OR_LATER.has(order.status)) return; // a repeat event
    if (order.status !== "AUTHORIZED") {
      this.log.error(
        `${event.id}: order ${orderId} is ${order.status} but its payment was captured: ` +
          "stock isn't reserved, the admin must refund or fulfil it by hand",
      );
      return;
    }

    await transitionOrder(tx, orderId, "AUTHORIZED", "PAID");
    const items = await tx.orderItem.aggregate({ where: { orderId }, _sum: { quantity: true } });
    const paid = {
      orderId,
      number: order.number,
      totalCents: order.totalCents,
      itemCount: items._sum.quantity ?? 0,
      at: new Date().toISOString(),
    };
    this.log.log(`${event.id}: order ${order.number} PAID`);
    return async () => {
      const results = await Promise.allSettled([
        this.emails.enqueue(EMAIL_JOBS.orderConfirmation, orderId),
        this.events.publish({ name: "order.paid", payload: paid }),
      ]);
      const failed = results.flatMap((r) =>
        r.status === "rejected"
          ? [r.reason instanceof Error ? r.reason.message : String(r.reason)]
          : [],
      );
      if (failed.length > 0) throw new Error(`paid follow-up: ${failed.join("; ")}`);
    };
  }
}
