import { NotFoundException } from "@nestjs/common";
import { orderNumberSchema } from "@shelfwise/shared";

import type { RequestUser } from "../../../../common/request-user.js";
import type { Prisma } from "../../../../generated/prisma/client.js";
import type { PrismaService } from "../../../../prisma/prisma.service.js";

const NOT_FOUND = "No order with that number.";

/** The reader's own order by number; anyone else's is a 404, like an unknown one. */
export async function ownReturnOrder(
  db: Prisma.TransactionClient | PrismaService,
  user: RequestUser,
  number: string,
) {
  const order = orderNumberSchema.safeParse(number).success
    ? await db.order.findUnique({
        where: { number },
        select: {
          id: true,
          number: true,
          userId: true,
          status: true,
          shippingCents: true,
          shippingDiscountCents: true,
          totalCents: true,
          giftCardCents: true,
          shippingAddress: true,
          items: { select: { id: true, title: true, quantity: true, unitPriceCents: true } },
          shipments: {
            select: { shippedAt: true, deliveredAt: true },
            orderBy: { shippedAt: "asc" },
          },
          statusEvents: { select: { status: true, at: true } },
        },
      })
    : null;
  if (!order || order.userId !== user.id) throw new NotFoundException(NOT_FOUND);
  return order;
}

export type ReturnOrder = Awaited<ReturnType<typeof ownReturnOrder>>;

/** When the order arrived: the last parcel, else the status history. */
export function deliveredAt(order: ReturnOrder): Date | null {
  return order.shipments.length > 0 && order.shipments.every((s) => s.deliveredAt)
    ? new Date(Math.max(...order.shipments.map((s) => s.deliveredAt!.getTime())))
    : (order.statusEvents.find((e) => e.status === "DELIVERED")?.at ?? null);
}

export function shippedAt(order: ReturnOrder): Date | null {
  return (
    order.shipments[0]?.shippedAt ??
    order.statusEvents.find((e) => e.status === "SHIPPED")?.at ??
    null
  );
}
