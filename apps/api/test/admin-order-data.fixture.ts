import { randomUUID } from "node:crypto";

import { type OrderStatus } from "@shelfwise/shared";

import { PrismaService } from "../src/prisma/prisma.service.js";

export function adminOrderData(
  getPrisma: () => PrismaService,
  email: string,
  tag: string,
  book: string,
  nextSerial: () => number,
) {
  const orderIn = async (status: OrderStatus) => {
    const id = randomUUID();
    await getPrisma().order.create({
      data: {
        id,
        number: `SW-1998-${String(nextSerial() % 1_000_000).padStart(6, "0")}`,
        email,
        status,
        authorizedAt: status === "PENDING" ? null : new Date(),
        subtotalCents: 2598,
        shippingCents: 0,
        vatCents: 170,
        totalCents: 2598,
        shippingAddress: {
          fullName: "A B",
          line1: "Str. 1",
          postalCode: "10115",
          city: "Berlin",
          country: "DE",
        },
        stripePaymentIntentId: `pi_${id}`,
        items: {
          create: {
            productId: book,
            title: "T",
            authorNames: "A",
            format: "PAPERBACK",
            isbn: "9780000000002",
            unitPriceCents: 1299,
            quantity: 2,
            vatRateBps: 700,
          },
        },
      },
    });
    return id;
  };

  return { orderIn };
}
