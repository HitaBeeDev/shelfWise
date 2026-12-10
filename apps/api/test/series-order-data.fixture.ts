import { randomUUID } from "node:crypto";

import type { OrderStatus } from "../src/generated/prisma/client.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

export function seriesOrderData(
  getPrisma: () => PrismaService,
  userId: string,
  email: string,
  bookIds: Record<string, string>,
) {
  const order = async (status: OrderStatus, key: string) => {
    const id = randomUUID();
    await getPrisma().order.create({
      data: {
        id,
        number: testOrderNumber(id),
        userId,
        email,
        status,
        ...(status === "CANCELLED" && { cancelReason: "CUSTOMER_REQUEST" }),
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 1000,
        shippingAddress: { fullName: "R", line1: "Str. 1", postalCode: "10115", city: "Berlin" },
        items: {
          create: {
            productId: bookIds[key],
            quantity: 1,
            unitPriceCents: 1000,
            title: "T",
            authorNames: "A",
            format: "PAPERBACK",
            isbn: "9780000000000",
            vatRateBps: 700,
          },
        },
      },
    });
  };

  return { order };
}
