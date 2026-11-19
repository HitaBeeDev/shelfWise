import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Personalization, PersonalShelves } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Consent to personalised suggestions (CHECKLIST 25.2): off by default, and off means
 * none of the reader's activity is used; on records when; off withdraws at once.
 */
describe("personalization consent (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workIds = [randomUUID(), randomUUID()];
  const productIds = [randomUUID(), randomUUID()];
  const reader = randomUUID();

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `pc-${tag}`, name: "PC" } });
    await prisma.work.createMany({ data: workIds.map((id) => ({ id, title: "PC" })) });
    for (const [i, id] of productIds.entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `pc-${tag}-${i}`,
          isbn: testIsbn(),
          workId: workIds[i]!,
          genreId,
          title: `PC ${i}`,
          description: "Consent fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock: 1,
        },
      });
    }
    // Activity that would feed the shelves: an interest and a remembered view.
    await prisma.user.create({
      data: {
        id: reader,
        email: `pc-${tag}@example.test`,
        name: "P",
        rememberViews: true,
        interests: { create: { genreId } },
        recentlyViewed: { create: { productId: productIds[0]! } },
      },
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: reader } });
      await prisma.product.deleteMany({ where: { id: { in: productIds } } });
      await prisma.work.deleteMany({ where: { id: { in: workIds } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });

  const api = () => request(app.getHttpServer());
  const kinds = async () =>
    ((await api().get("/api/v1/personal/shelves").expect(200)).body as PersonalShelves).shelves.map(
      (s) => s.kind,
    );
  const set = async (enabled: boolean) =>
    (await api().patch("/api/v1/account/personalization").send({ enabled }).expect(200))
      .body as Personalization;

  it("signed-in only", async () => {
    signedIn = null;
    await api().get("/api/v1/account/personalization").expect(401);
    await api().patch("/api/v1/account/personalization").send({ enabled: true }).expect(401);
  });

  it("is off by default: no recommendations, only the history they opted into", async () => {
    expect((await api().get("/api/v1/account/personalization").expect(200)).body).toEqual({
      enabled: false,
      since: null,
    });
    expect(await kinds()).toEqual(["RECENTLY_VIEWED"]);
  });

  it("on: records when, and the activity is used; on again keeps the first time", async () => {
    const on = await set(true);
    expect(on.enabled).toBe(true);
    expect(Date.now() - Date.parse(on.since!)).toBeLessThan(60_000);
    expect(await kinds()).toContain("PICKED_FOR_YOU");
    expect((await set(true)).since).toBe(on.since);
  });

  it("off withdraws at once, and keeps the reader's own settings", async () => {
    expect(await set(false)).toEqual({ enabled: false, since: null });
    expect(await kinds()).toEqual(["RECENTLY_VIEWED"]);
    expect(await prisma.userInterest.count({ where: { userId: reader } })).toBe(1);
  });
});
