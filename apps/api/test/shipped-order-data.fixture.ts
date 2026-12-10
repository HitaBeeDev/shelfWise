import { randomUUID } from "node:crypto";

import type { OrderStatus } from "@shelfwise/shared";

import { PrismaService } from "../src/prisma/prisma.service.js";

export function shippedOrderData(
  getPrisma: () => PrismaService,
  tag: string,
  addresses: string[],
  nextSerial: () => number,
) {
  const orderIn = async (status: OrderStatus, owner: string | null) => {
    const id = randomUUID();
    const email = `shipped-${tag}-${addresses.length}@example.test`;
    addresses.push(email);
    const number = `SW-1996-${String(nextSerial() % 1_000_000).padStart(6, "0")}`;
    await getPrisma().order.create({
      data: {
        id,
        number,
        userId: owner,
        email,
        status,
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 111,
        totalCents: 1694,
        shippingAddress: {
          fullName: "Ada Lovelace",
          line1: "Torstraße 1",
          postalCode: "10119",
          city: "Berlin",
          country: "DE",
        },
        items: {
          create: {
            title: `Shipped ${tag}`,
            authorNames: "A",
            format: "PAPERBACK",
            isbn: "9780000000002",
            unitPriceCents: 1299,
            quantity: 1,
            vatRateBps: 700,
          },
        },
      },
    });
    return { id, email, number };
  };

  return { orderIn };
}
