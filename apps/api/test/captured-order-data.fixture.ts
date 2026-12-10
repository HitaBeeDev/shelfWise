import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";

type Status = "PENDING" | "AUTHORIZED" | "PAID" | "CANCELLED" | "EXPIRED";

export function capturedOrderData(getPrisma: () => PrismaService, email: string) {
  let counter = 0;
  const orderWith = async (status: Status) => {
    const id = randomUUID();
    counter += 1;
    await getPrisma().order.create({
      data: {
        id,
        // Valid for orderNumberSchema, and 1999 can never collide with a real or demo order.
        number: `SW-1999-${String(counter * 1000 + Math.floor(Math.random() * 1000)).padStart(6, "0")}`,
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
