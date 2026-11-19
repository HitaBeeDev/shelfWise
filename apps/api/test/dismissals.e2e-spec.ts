import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { PersonalShelves } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ "Not interested" (CHECKLIST 25.2): per reader and per work (every edition hidden),
 * idempotent, undoable, and honoured by the personal shelves for readers and guests.
 */
describe("not interested (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const reader = randomUUID();
  const works = [randomUUID(), randomUUID(), randomUUID()];
  const [en, de, other, third] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `ni-${tag}`, name: "NI genre" } });
    await prisma.work.createMany({ data: works.map((id) => ({ id, title: "NI" })) });
    const books: [string, string, string][] = [
      [en, works[0]!, "en"],
      [de, works[0]!, "de"],
      [other, works[1]!, "en"],
      [third, works[2]!, "en"],
    ];
    for (const [i, [id, workId, language]] of books.entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `ni-${tag}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `NI ${i}`,
          description: "Not interested fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language,
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock: 2,
          ratingAvg: 5 - i * 0.1,
          ratingCount: 20,
        },
      });
    }
    await prisma.user.create({
      data: { id: reader, email: `ni-${tag}@example.test`, name: "N", personalizedAt: new Date() },
    });
    // Interests alone fill "Picked for you" with this genre's books.
    await prisma.userInterest.create({ data: { userId: reader, genreId } });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: reader } });
      await prisma.product.deleteMany({ where: { id: { in: [en, de, other, third] } } });
      await prisma.work.deleteMany({ where: { id: { in: works } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });

  const api = () => request(app.getHttpServer());
  const picked = async (query = "") => {
    const body = (await api().get(`/api/v1/personal/shelves${query}`).expect(200))
      .body as PersonalShelves;
    return (body.shelves.find((s) => s.kind === "PICKED_FOR_YOU")?.books ?? []).map(
      (b) => b.book.workId,
    );
  };
  const count = async () =>
    ((await api().get("/api/v1/account/dismissed").expect(200)).body as { count: number }).count;

  it("signed-in only, and unknown books are a 404", async () => {
    signedIn = null;
    await api().get("/api/v1/account/dismissed").expect(401);
    await api().post("/api/v1/account/dismissed").send({ productId: en }).expect(401);
    signedIn = reader;
    await api().post("/api/v1/account/dismissed").send({ productId: randomUUID() }).expect(404);
    await api().post("/api/v1/account/dismissed").send({ productId: "nope" }).expect(404);
  });

  it("hides the whole work, idempotently, and undo brings it back", async () => {
    expect(await picked()).toEqual([works[0], works[1], works[2]]);

    await api().post("/api/v1/account/dismissed").send({ productId: en }).expect(204);
    await api().post("/api/v1/account/dismissed").send({ productId: de }).expect(204); // same work
    expect(await count()).toBe(1);
    expect(await picked()).toEqual([works[1], works[2]]);

    await api().delete(`/api/v1/account/dismissed/${de}`).expect(204);
    await api().delete(`/api/v1/account/dismissed/${de}`).expect(204);
    expect(await count()).toBe(0);
    expect(await picked()).toEqual([works[0], works[1], works[2]]);
  });

  it("show them again clears every one", async () => {
    await api().post("/api/v1/account/dismissed").send({ productId: en }).expect(204);
    await api().post("/api/v1/account/dismissed").send({ productId: other }).expect(204);
    expect(await count()).toBe(2);
    await api().delete("/api/v1/account/dismissed").expect(204);
    expect(await count()).toBe(0);
  });

  it("a guest's hidden books (sent by the browser) are left off too", async () => {
    signedIn = null;
    const body = (
      await api()
        .get("/api/v1/personal/shelves")
        .query({ viewed: third, hidden: `${de},junk` })
        .expect(200)
    ).body as PersonalShelves;
    const suggested = body.shelves
      .filter((s) => s.kind !== "RECENTLY_VIEWED")
      .flatMap((s) => s.books.map((b) => b.book.workId));
    expect(suggested).not.toContain(works[0]);
  });
});
