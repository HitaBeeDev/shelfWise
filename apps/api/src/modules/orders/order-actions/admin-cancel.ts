import { BadGatewayException, HttpException, type Logger } from "@nestjs/common";
import type { OrderStatus, UpdateOrderStatusInput } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import type { PaymentGateway } from "../../payments/payment-gateway.js";
import { restockOrder } from "../../payments/restock.js";
import { transitionOrder } from "../transition-order.js";

type CancelInput = Extract<UpdateOrderStatusInput, { action: "CANCEL" }>;

/**
 * Cancelling a paid order refunds it; an unpaid one releases its authorization. Either way
 * the copies go back on the shelf, except a PENDING order's, which never took any.
 */
export async function cancelByAdmin(
  tx: Prisma.TransactionClient,
  gateway: PaymentGateway,
  log: Logger,
  order: { id: string; from: OrderStatus; to: OrderStatus; payment: string | null },
  input: CancelInput,
): Promise<{ id: string; slug: string }[]> {
  const { id, from, to, payment } = order;
  if (to === "REFUNDED") {
    if (!payment) throw new Error(`Order ${id} is ${from} without a payment`);
    await atStripe(log, id, "refund", () => gateway.refund(payment, id));
    await transitionOrder(tx, id, from, to);
  } else {
    if (payment) {
      await atStripe(log, id, "release", () => gateway.cancelAuthorization(payment, id));
    }
    await transitionOrder(tx, id, from, to, { cancelReason: input.reason });
  }
  return from !== "PENDING" ? restockOrder(tx, id) : [];
}

/** A failure rolls back the transaction and answers 502 so the admin can retry. */
async function atStripe(log: Logger, orderId: string, what: string, call: () => Promise<void>) {
  try {
    await call();
  } catch (error) {
    if (error instanceof HttpException) throw error;
    log.error(`Order ${orderId}: Stripe ${what} failed: ${String(error)}`);
    // The client only sees the generic 5xx message; the log has this.
    throw new BadGatewayException(`Stripe ${what} failed; order ${orderId} unchanged`);
  }
}
