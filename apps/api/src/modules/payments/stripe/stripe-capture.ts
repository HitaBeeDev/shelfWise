import type Stripe from "stripe";

import { CaptureImpossibleError } from "../payment-gateway.js";
import {
  cancelIdempotencyKey,
  captureIdempotencyKey,
  isUnexpectedState,
} from "./stripe-requests.js";

/* The manual-capture lifecycle of a PaymentIntent: release it, or take the money. */

export async function cancelAuthorization(
  stripe: Stripe,
  paymentIntentId: string,
  orderId: string,
): Promise<void> {
  try {
    await stripe.paymentIntents.cancel(
      paymentIntentId,
      {},
      { idempotencyKey: cancelIdempotencyKey(orderId) },
    );
  } catch (error) {
    // Already cancelled, or captured meanwhile (the capture path handles that).
    if (isUnexpectedState(error)) return;
    throw error;
  }
}

export async function capture(
  stripe: Stripe,
  paymentIntentId: string,
  orderId: string,
  amountCents?: number,
): Promise<"captured" | "already-captured"> {
  try {
    await stripe.paymentIntents.capture(
      paymentIntentId,
      // Stripe releases the rest of the authorisation.
      amountCents === undefined ? {} : { amount_to_capture: amountCents },
      { idempotencyKey: captureIdempotencyKey(orderId) },
    );
    return "captured";
  } catch (error) {
    if (!isUnexpectedState(error)) throw error; // worth retrying
    // Already captured is success; anything else will never become capturable.
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status === "succeeded") return "already-captured";
    throw new CaptureImpossibleError(paymentIntentId, intent.status);
  }
}
