import { randomUUID } from "node:crypto";

import { bookshelfSchema, shelfBookSchema, shelfEntrySchema } from "@shelfwise/shared";
import request from "supertest";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

export function bookshelfRequests(
  api: () => ReturnType<typeof request>,
  getPrisma: () => PrismaService,
  reader: string,
  tag: string,
) {
  const path = "/api/v1/account/bookshelf";
  const shelf = async () => bookshelfSchema.parse((await api().get(path).expect(200)).body);
  const add = async (body: object) =>
    shelfEntrySchema.parse((await api().post(path).send(body).expect(201)).body);
  const patch = (id: string, body: object) => api().patch(`${path}/${id}`).send(body);
  const bookInfo = async (productId: string) =>
    shelfBookSchema.parse((await api().get(`${path}/book/${productId}`).expect(200)).body);
  const buy = (productId: string, status = "PAID") => {
    const id = randomUUID();
    return getPrisma().order.create({
      data: {
        id,
        number: testOrderNumber(id),
        userId: reader,
        email: `bs-${tag}@example.test`,
        status: status as "PAID",
        ...(status === "CANCELLED" && { cancelReason: "CUSTOMER_REQUEST" as const }),
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 1000,
        shippingAddress: { fullName: "R", line1: "Str. 1", postalCode: "10115", city: "Berlin" },
        items: {
          create: {
            productId,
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

  return { path, shelf, add, patch, bookInfo, buy };
}
