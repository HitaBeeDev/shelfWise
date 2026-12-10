import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { MAILPIT, mailTo } from "./mailpit-message.fixture.js";
import { signedInAs } from "./setup/sign-in.js";
import { shippedOrderData } from "./shipped-order-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const userId = randomUUID();
  const addresses: string[] = [];
  let serial = Math.floor(Math.random() * 900_000);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CacheInvalidationService)
      .useValue({ invalidate: () => Promise.resolve() })
      .compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => ({ id: randomUUID(), role: "ADMIN" })));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: { id: userId, email: `ship-${tag}@example.test`, name: "U" },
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

  const { orderIn } = shippedOrderData(
    () => prisma,
    tag,
    addresses,
    () => ++serial,
  );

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
