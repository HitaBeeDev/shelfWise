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
import { EmailQueue } from "../src/queues/email.queue.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Restock and list-price emails for wishlist books (CHECKLIST 25.6): only for lists
 * with emails on, one per restock or price change, claimed against Postgres, queued in
 * Redis (the send path is the same EmailJobs worker as every email).
 */
describe("wishlist alerts (database, Redis)", () => {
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
    await prisma.genre.create({ data: { id: genreId, slug: `wla-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    for (const [i, id] of [paperback, hardcover].entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `wla-${tag}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `Alert ${tag} ${i}`,
          authorNames: "A",
          description: "Wishlist alert fixture",
          publisher: "Test",
          format: i === 0 ? "PAPERBACK" : "HARDCOVER",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000 + i * 1000,
          stock: 0,
        },
      });
    }
    await prisma.user.create({ data: { id: userId, email: `wla-${tag}@example.test`, name: "R" } });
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

  it("sends nothing while the list's emails are off", async () => {
    expect((await notify(false)).body).toMatchObject({ notify: false });
    await setStock(paperback, 3);
    expect(await alerts.check([paperback])).toBe(0);
  });

  it("★ one email per restock: sold out, back (1), again (0), sold out, back (1)", async () => {
    expect((await notify(true)).body).toMatchObject({ notify: true });
    expect(await entry()).toEqual({ awaitingRestock: true, lastPriceCents: 1000 });
    expect(await alerts.check([paperback])).toBe(0); // still sold out

    await setStock(paperback, 3);
    expect(await alerts.check([paperback])).toBe(1);
    expect(await alerts.check([paperback])).toBe(0);
    expect((await entry()).awaitingRestock).toBe(false);

    await setStock(paperback, 0);
    expect(await alerts.check([paperback])).toBe(0);
    expect((await entry()).awaitingRestock).toBe(true);
    await setStock(paperback, 1);
    expect(await alerts.check([paperback])).toBe(1);
  });

  it("★ concurrent checks claim a restock once", async () => {
    await notify(true);
    await setStock(paperback, 2);
    const counts = await Promise.all(Array.from({ length: 5 }, () => alerts.check([paperback])));
    expect(counts.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it("★ a list-price change is one email with the old and new price", async () => {
    await setStock(paperback, 2);
    await notify(true); // baseline: in stock at 10 €
    expect(await alerts.check([paperback])).toBe(0);
    const spy = vi.spyOn(app.get(EmailQueue), "enqueueWishlistAlerts");
    await prisma.product.update({ where: { id: paperback }, data: { priceCents: 1200 } });
    expect(await alerts.check([paperback])).toBe(1);
    expect(spy).toHaveBeenCalledWith([
      expect.objectContaining({ wishlistAlert: "price", fromCents: 1000, toCents: 1200 }),
    ]);
    expect(await alerts.check([paperback])).toBe(0);
    expect((await entry()).lastPriceCents).toBe(1200);
    spy.mockRestore();
  });

  it("an any-format entry is back when any format of the title is", async () => {
    await api()
      .post("/api/v1/account/wishlist")
      .send({ productId: hardcover, anyFormat: true })
      .expect(204);
    await notify(true);
    const [only] = await prisma.wishlistItem.findMany({
      where: { wishlistId: listId },
      select: { productId: true, awaitingRestock: true },
    });
    // Folded into one: the any-format entry (saved on the hardcover) stays.
    expect(only).toEqual({ productId: hardcover, awaitingRestock: true });
    // The paperback's check finds the any-format entry saved on the hardcover.
    await setStock(paperback, 1);
    expect(await alerts.check([paperback])).toBe(1);
  });

  it("keeps the restock for later when the email can't be queued", async () => {
    await notify(true);
    await setStock(paperback, 2);
    const spy = vi
      .spyOn(app.get(EmailQueue), "enqueueWishlistAlerts")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(alerts.check([paperback])).rejects.toThrow("Redis unreachable");
    expect((await entry()).awaitingRestock).toBe(true);
    spy.mockRestore();
    expect(await alerts.sweep()).toBeGreaterThanOrEqual(1); // the hourly backstop
    expect((await entry()).awaitingRestock).toBe(false);
  });

  it("composes at send time: nothing once emails are off, or if sold out again", async () => {
    await notify(true);
    await setStock(paperback, 2);
    const job = {
      wishlistAlert: "restock" as const,
      userId,
      wishlistId: listId,
      productId: paperback,
    };
    const message = await alerts.alertEmail(job);
    expect(message?.subject).toBe(`Back in stock: Alert ${tag} 0`);
    await setStock(paperback, 0);
    expect(await alerts.alertEmail(job)).toBeNull();
    expect((await entry()).awaitingRestock).toBe(true); // waits for the next restock
    await setStock(paperback, 2);
    await notify(false);
    expect(await alerts.alertEmail(job)).toBeNull();
  });
});
