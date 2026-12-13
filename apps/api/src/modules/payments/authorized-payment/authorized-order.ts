import type { Logger } from "@nestjs/common";
import type Stripe from "stripe";

import type { Prisma } from "../../../generated/prisma/client.js";
import { authorizationMismatch } from "../authorization.js";
import { eventOrderId } from "../payment-event-order.js";

export interface OrderToAuthorize {
  orderId: string;
  isDemo: boolean;
  intent: Stripe.PaymentIntent;
}

/**
 * The PENDING order an authorization event is for, row-locked; null (logged) when the
 * event names no order, the order is gone, the amounts disagree, or it was handled before.
 */
export async function lockOrderToAuthorize(
  tx: Prisma.TransactionClient,
  event: Stripe.Event,
  log: Logger,
): Promise<OrderToAuthorize | null> {
  const intent = event.data.object as Stripe.PaymentIntent;
  const orderId = eventOrderId(event, intent, log);
  if (!orderId) return null;
  const [order] = await tx.$queryRaw<
    {
      status: string;
      totalCents: number;
      giftCardCents: number;
      currency: string;
      isDemo: boolean;
      stripePaymentIntentId: string | null;
    }[]
  >`
    SELECT status::text AS status, total_cents AS "totalCents",
           gift_card_cents AS "giftCardCents", currency, is_demo AS "isDemo",
           stripe_payment_intent_id AS "stripePaymentIntentId"
    FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
  if (!order) {
    log.error(`${event.id}: no order ${orderId} for PaymentIntent ${intent.id}`);
    return null;
  }
  const mismatch = authorizationMismatch(order, {
    id: intent.id,
    status: intent.status,
    currency: intent.currency,
    amountCapturable: intent.amount_capturable,
  });
  if (mismatch) {
    log.error(`${event.id}: order ${orderId} not reserved: ${mismatch}`);
    return null;
  }
  if (order.status !== "PENDING") {
    // A repeat event, or a dead order. An EXPIRED order's PaymentIntent was cancelled
    // before it expired, so this authorisation is already released.
    log.warn(`${event.id}: order ${orderId} is ${order.status}, nothing reserved`);
    return null;
  }
  return { orderId, isDemo: order.isDemo, intent };
}
