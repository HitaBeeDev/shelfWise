import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { WishlistAlertsService } from "../src/modules/inventory/wishlist-alerts.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { signedInAs } from "./setup/sign-in.js";
import { seedTestData } from "./wishlist-alerts-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let alerts: WishlistAlertsService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const [paperback, hardcover] = [randomUUID(), randomUUID()];
  let listId = "";
  let signedIn: string | null = userId;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    alerts = app.get(WishlistAlertsService);
    await seedTestData(prisma, { genreId, tag, workId, paperback, hardcover, userId });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.product.deleteMany({ where: { id: { in: [paperback, hardcover] } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(async () => {
    signedIn = userId;
    await prisma.wishlist.deleteMany({ where: { userId } });
    await prisma.product.updateMany({
      where: { id: { in: [paperback, hardcover] } },
      data: { stock: 0 },
    });
    await prisma.product.update({ where: { id: paperback }, data: { priceCents: 1000 } });
    await api().post("/api/v1/account/wishlist").send({ productId: paperback }).expect(204);
    listId = (await prisma.wishlist.findFirstOrThrow({ where: { userId }, select: { id: true } }))
      .id;
  });

  const api = () => request(app.getHttpServer());
  const notify = (on: boolean) =>
    api().patch(`/api/v1/account/wishlists/${listId}`).send({ notify: on }).expect(200);
  const entry = (productId = paperback) =>
    prisma.wishlistItem.findUniqueOrThrow({
      where: { wishlistId_productId: { wishlistId: listId, productId } },
      select: { awaitingRestock: true, lastPriceCents: true },
    });
  const setStock = (id: string, stock: number) =>
    prisma.product.update({ where: { id }, data: { stock }, select: { id: true } });

  return {
    notify,
    setStock,
    paperback,
    get alerts() {
      return alerts;
    },
    entry,
    api,
    hardcover,
    get prisma() {
      return prisma;
    },
    get listId() {
      return listId;
    },
    get app() {
      return app;
    },
    userId,
    tag,
  };
}
