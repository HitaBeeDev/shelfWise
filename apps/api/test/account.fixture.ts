import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./account-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const withPassword = randomUUID();
  const withoutPassword = randomUUID();
  const leaving = randomUUID();
  const orderId = randomUUID();
  const users = [withPassword, withoutPassword, leaving];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { withPassword, tag, withoutPassword, leaving, orderId });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { id: orderId } });
      await prisma.user.deleteMany({ where: { id: { in: users } } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = null;
  });

  const api = () => request(app.getHttpServer());

  return {
    api,
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    withPassword,
    tag,
    withoutPassword,
    leaving,
    get prisma() {
      return prisma;
    },
    orderId,
    get app() {
      return app;
    },
  };
}
