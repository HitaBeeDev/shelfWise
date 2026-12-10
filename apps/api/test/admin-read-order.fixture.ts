import { randomUUID } from "node:crypto";

import { type OrderStatus } from "@shelfwise/shared";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

export function adminReadOrder(
  getPrisma: () => PrismaService,
  orders: Record<string, string>,
  email: string,
  isbn: string,
) {
  const order = async (
    name: string,
    status: OrderStatus,
    createdAt: Date,
    totalCents: number,
    item: { productId: string; quantity: number; unitPriceCents: number },
    userId: string | null = null,
  ) => {
    const id = randomUUID();
    orders[name] = id;
    await getPrisma().order.create({
      data: {
        id,
        number: testOrderNumber(id),
        userId,
        email,
        status,
        subtotalCents: totalCents,
        shippingCents: 0,
        vatCents: 0,
        totalCents,
        shippingAddress: {
          fullName: "A Reader",
          line1: "Str. 1",
          postalCode: "10115",
          city: "Berlin",
        },
        createdAt,
        items: {
          create: [
            {
              ...item,
              title: "T",
              authorNames: "A",
              format: "PAPERBACK",
              isbn,
              vatRateBps: 700,
            },
          ],
        },
      },
    });
  };

  return { order };
}
