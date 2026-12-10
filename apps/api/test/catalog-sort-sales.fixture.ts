import { randomUUID } from "node:crypto";

import type { OrderStatus } from "../src/generated/prisma/client.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

export async function seedCatalogSales(
  prisma: PrismaService,
  ids: Record<"A" | "B" | "C" | "D", string>,
  email: string,
  day: number,
): Promise<void> {
  // B: 2 + 1 sold. C: 1. A: nothing that counts (refunded, cancelled, only authorised,
  // or sold before the 90-day window), though more copies than anyone.
  const orders: [string, OrderStatus, number, number][] = [
    [ids.B, "PAID", 2, 1],
    [ids.B, "SHIPPED", 1, 10],
    [ids.C, "DELIVERED", 1, 2],
    [ids.A, "REFUNDED", 9, 1],
    [ids.A, "CANCELLED", 5, 1],
    [ids.A, "AUTHORIZED", 4, 1],
    [ids.A, "PAID", 7, 100],
  ];
  for (const [productId, status, quantity, daysAgo] of orders) {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status,
        ...(status === "CANCELLED" && { cancelReason: "CUSTOMER_REQUEST" }),
        subtotalCents: 1000 * quantity,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 1000 * quantity,
        shippingAddress: {
          fullName: "A Reader",
          line1: "Str. 1",
          postalCode: "10115",
          city: "Berlin",
        },
        createdAt: new Date(Date.now() - daysAgo * day),
        items: {
          create: {
            productId,
            quantity,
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
  }
}
