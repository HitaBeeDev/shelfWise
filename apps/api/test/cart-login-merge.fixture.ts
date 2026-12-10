import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { Device } from "./cart-device.fixture.js";
import { seedTestData } from "./cart-login-merge-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = (n: string) => `merge-${n}-${tag}@example.com`;
  const password = "correct horse battery staple";
  const genreId = randomUUID();
  const workId = randomUUID();
  const books = { plenty: randomUUID(), few: randomUUID(), other: randomUUID() };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    vi.spyOn(app.get(EmailQueue), "enqueueAccountEmail").mockResolvedValue();
    await seedTestData(prisma, { genreId, tag, workId, books });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.cart.deleteMany({
        where: { items: { some: { productId: { in: Object.values(books) } } } },
      });
      await prisma.user.deleteMany({ where: { email: { endsWith: `-${tag}@example.com` } } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  return {
    newDevice: () => new Device(api, email, password),
    books,
    get prisma() {
      return prisma;
    },
    api,
    email,
  };
}
