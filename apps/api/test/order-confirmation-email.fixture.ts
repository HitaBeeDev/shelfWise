import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { OrderStatus } from "@shelfwise/shared";

import { AppModule } from "../src/app.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { MAILPIT, mailTo } from "./mailpit-message.fixture.js";

export function setup() {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const userId = randomUUID();
  const addresses: string[] = [];
  let serial = Math.floor(Math.random() * 900_000);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = await module.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: { id: userId, email: `mail-${tag}@example.test`, name: "U" },
    });
    app.get(EmailJobs).start();
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email: { in: addresses } } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    for (const to of addresses) {
      await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`, {
        method: "DELETE",
      });
    }
    await app?.close();
  });

  const orderIn = async (status: OrderStatus, owner: string | null) => {
    const id = randomUUID();
    const email = `confirm-${tag}-${addresses.length}@example.test`;
    addresses.push(email);
    const number = `SW-1997-${String(++serial % 1_000_000).padStart(6, "0")}`;
    await prisma.order.create({
      data: {
        id,
        number,
        userId: owner,
        email,
        status,
        subtotalCents: 2598,
        shippingCents: 395,
        vatCents: 196,
        totalCents: 2993,
        shippingAddress: {
          fullName: "Ada Lovelace",
          line1: "Torstraße 1",
          postalCode: "10119",
          city: "Berlin",
          country: "DE",
        },
        items: {
          create: {
            title: `Kafka am Strand ${tag}`,
            authorNames: "Haruki Murakami",
            format: "PAPERBACK",
            isbn: "9780000000002",
            unitPriceCents: 1299,
            quantity: 2,
            vatRateBps: 700,
          },
        },
      },
    });
    return { id, email, number };
  };

  return {
    orderIn,
    userId,
    get app() {
      return app;
    },
    mailTo,
    tag,
  };
}
