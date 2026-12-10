import type { Logger } from "@nestjs/common";
import type Stripe from "stripe";

import { isUuid } from "../../common/uuid.js";

/**
 * The order a PaymentIntent event is for, from the metadata set at checkout, never from
 * anything the browser sent; null (logged) when it's missing or malformed.
 */
export function eventOrderId(
  event: Stripe.Event,
  intent: Stripe.PaymentIntent,
  log: Logger,
): string | null {
  const orderId = intent.metadata?.orderId;
  if (orderId && isUuid(orderId)) return orderId;
  log.error(`${event.id}: PaymentIntent ${intent.id} has no valid metadata.orderId`);
  return null;
}
