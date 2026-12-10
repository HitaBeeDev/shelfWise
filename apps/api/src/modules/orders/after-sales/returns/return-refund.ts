import { ConflictException } from "@nestjs/common";

import type { Prisma } from "../../../../generated/prisma/client.js";
import { PURCHASED_STATUSES } from "../../purchased-statuses.js";

const REFUNDING = new Set(["REFUND_STARTED", "REFUNDED"]);

export interface RefundToStart {
  pi: string;
  orderId: string;
  cents: number;
  /** Already refunded or being refunded for the order's other returns. */
  before: number;
}

/** What to refund once the transaction commits; only a paid order can be refunded. */
export async function refundToStart(
  tx: Prisma.TransactionClient,
  returnId: string,
  orderId: string,
  cents: number,
): Promise<RefundToStart> {
  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { status: true, stripePaymentIntentId: true },
  });
  if (!PURCHASED_STATUSES.includes(order.status) || !order.stripePaymentIntentId) {
    throw new ConflictException("Only a paid order can be refunded.");
  }
  const others = await tx.returnRequest.aggregate({
    where: { orderId, id: { not: returnId }, status: { in: [...REFUNDING] } },
    _sum: { refundCents: true },
  });
  return {
    pi: order.stripePaymentIntentId,
    orderId,
    cents,
    before: others._sum.refundCents ?? 0,
  };
}
