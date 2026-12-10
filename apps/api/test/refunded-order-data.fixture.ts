import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

type Status = "PENDING" | "PAID" | "FULFILLED" | "SHIPPED" | "DELIVERED";

export function refundedOrderData(getPrisma: () => PrismaService, email: string, book: string) {
  /** An order of 2 copies (2 × 12,99 € + 3,95 € = 29,93 €) in the given status. */
  const orderWith = async (status: Status) => {
    const id = randomUUID();
    await getPrisma().order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status,
        subtotalCents: 2598,
        shippingCents: 395,
        vatCents: 196,
        totalCents: 2993,
        shippingAddress: {},
        stripePaymentIntentId: `pi_${id}`,
        items: {
          create: [
            {
              productId: book,
              title: "T",
              authorNames: "A",
              format: "PAPERBACK",
              isbn: "9780000000000",
              unitPriceCents: 1299,
              quantity: 2,
              vatRateBps: 700,
            },
          ],
        },
      },
    });
    return id;
  };

  return { orderWith };
}
