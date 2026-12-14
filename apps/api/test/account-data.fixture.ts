import { hash } from "@node-rs/argon2";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    withPassword,
    tag,
    withoutPassword,
    leaving,
    orderId,
  }: {
    withPassword: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    withoutPassword: `${string}-${string}-${string}-${string}-${string}`;
    leaving: `${string}-${string}-${string}-${string}-${string}`;
    orderId: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.user.createMany({
    data: [
      {
        id: withPassword,
        email: `acc-${tag}-a@example.test`,
        name: "Ann",
        passwordHash: await hash("old-password-123"),
      },
      { id: withoutPassword, email: `acc-${tag}-g@example.test`, name: "Gus" },
      { id: leaving, email: `acc-${tag}-l@example.test`, name: "Lea" },
    ],
  });
  await prisma.order.create({
    data: {
      id: orderId,
      number: testOrderNumber(orderId),
      userId: leaving,
      email: `acc-${tag}-l@example.test`,
      status: "DELIVERED",
      subtotalCents: 1000,
      shippingCents: 0,
      vatCents: 65,
      totalCents: 1000,
      shippingAddress: {
        fullName: "Lea Muster",
        line1: "Hauptstr. 1",
        postalCode: "1010",
        city: "Wien",
        country: "AT",
      },
      billingAddress: {
        fullName: "Lea Muster",
        line1: "Bahnhofstr. 3",
        postalCode: "8001",
        city: "Zürich",
        country: "CH",
      },
      items: {
        create: {
          title: "Gift",
          authorNames: "",
          format: "PAPERBACK",
          isbn: testIsbn(),
          unitPriceCents: 1000,
          quantity: 1,
          vatRateBps: 700,
          isGift: true,
          giftMessage: "Happy birthday, Max!",
        },
      },
    },
  });
}
