import { amountDue } from "@shelfwise/shared";

import type { PrismaService } from "../../../prisma/prisma.service.js";

/** The order as the demo provider sees it: its status and what is due. */
export function demoOrder(prisma: PrismaService, orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true, totalCents: true, giftCardCents: true, paymentMethod: true },
  });
}

/** The Stripe-shaped facts every demo event carries. */
export function demoFacts(
  paymentIntentId: string,
  orderId: string,
  order: { totalCents: number; giftCardCents: number; paymentMethod: string | null },
) {
  return {
    paymentIntentId,
    orderId,
    amountCents: amountDue(order),
    method: order.paymentMethod ?? "card",
  };
}
