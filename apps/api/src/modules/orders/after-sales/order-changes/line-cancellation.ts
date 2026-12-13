import { ConflictException } from "@nestjs/common";
import { amountDue } from "@shelfwise/shared";

import type { Prisma } from "../../../../generated/prisma/client.js";
import { type LockedOrder, type NewAmount, retotal } from "./locked-order.js";

export interface OrderLine {
  id: string;
  productId: string | null;
  title: string;
  quantity: number;
  unitPriceCents: number;
}

/**
 * Cancels one line: the totals are recomputed and the payment follows. Not offered with
 * gift cards, whose money is spread over the lines.
 */
export async function cancelLine(
  tx: Prisma.TransactionClient,
  order: LockedOrder,
  line: OrderLine,
): Promise<{ restocked: { id: string; slug: string }[]; newAmount: NewAmount | null }> {
  if (order.giftCardCents > 0) {
    throw new ConflictException(
      "This order is partly paid with a gift card: cancel the whole order instead.",
    );
  }
  await tx.orderLineCancellation.create({
    data: {
      orderId: order.id,
      productId: line.productId,
      title: line.title,
      quantity: line.quantity,
      lineTotalCents: line.unitPriceCents * line.quantity,
    },
    select: { id: true },
  });
  await tx.orderItem.delete({ where: { id: line.id }, select: { id: true } });
  let restocked: { id: string; slug: string }[] = [];
  if (order.status === "AUTHORIZED" && !order.isDemo && line.productId) {
    const [row] = await tx.$queryRaw<{ slug: string }[]>`
      UPDATE products SET stock = stock + ${line.quantity}, updated_at = now()
      WHERE id = ${line.productId}::uuid RETURNING slug`;
    if (row) restocked = [{ id: line.productId, slug: row.slug }];
  }
  const subtotal = order.subtotalCents - line.unitPriceCents * line.quantity;
  const totals = retotal(order, subtotal, order.shippingMethod);
  await tx.order.update({
    where: { id: order.id },
    data: { ...totals.totals, promoCode: totals.promoCode },
    select: { id: true },
  });
  const newAmount =
    order.status === "PENDING" && order.stripePaymentIntentId
      ? { pi: order.stripePaymentIntentId, cents: amountDue(totals.totals) }
      : null;
  return { restocked, newAmount };
}
