import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { afterSalesCheckout } from "./after-sales-checkout.fixture.js";
import { afterSalesData } from "./after-sales-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setupAfterSales() {
  const { tag, email, userId, books, seed, clear } = afterSalesData();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn = true;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: userId, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seed(prisma);
  }, 60_000);

  beforeEach(() => {
    signedIn = true;
  });

  afterAll(async () => {
    if (prisma) {
      await clear(prisma);
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const stock = async (id: string) =>
    (await prisma.product.findUniqueOrThrow({ where: { id }, select: { stock: true } })).stock;
  const until = async (check: () => Promise<boolean>) => {
    for (let i = 0; i < 50; i++) {
      if (await check()) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error("timed out");
  };
  const { authorizedOrder, getOrder, address } = afterSalesCheckout(api, email, books);

  return {
    api,
    tag,
    books,
    email,
    address,
    authorizedOrder,
    getOrder,
    stock,
    until,
    get app() {
      return app;
    },
    get prisma() {
      return prisma;
    },
    set signedIn(value: boolean) {
      signedIn = value;
    },
  };
}

export type AfterSalesFixture = ReturnType<typeof setupAfterSales>;
