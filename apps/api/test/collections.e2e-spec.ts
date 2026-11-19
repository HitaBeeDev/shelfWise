import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import type { MockInstance } from "vitest";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { berlinToday, CollectionsService } from "../src/modules/products/collections.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

type Body = Record<string, unknown>;

/**
 * ★ Curated collections and the homepage's data shelves (CHECKLIST 25.2): admin writes
 * over HTTP, what the public sees on which day, the DB CHECKs, and the book list's
 * `awardWinner` filter and `added` sort.
 */
describe("collections and homepage shelves (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let service: CollectionsService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const adminId = randomUUID();
  const works = [randomUUID(), randomUUID()];
  const books: { id: string; slug: string }[] = [];
  const collectionIds: string[] = [];
  let signedIn: { id: string; role: "CUSTOMER" | "ADMIN" } | null = null;
  let invalidate: MockInstance<CacheInvalidationService["invalidate"]>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => signedIn));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    service = app.get(CollectionsService);
    // Spied, not stubbed: the writes still clear Redis, so no test shelf outlives the run.
    invalidate = vi.spyOn(app.get(CacheInvalidationService), "invalidate");
    // Redis connects lazily, and the first check only starts connecting: open it now, as
    // any request would in a running API, so the first write's invalidation reaches it.
    await request(app.getHttpServer()).get("/api/v1/collections").expect(200);
    await prisma.genre.create({ data: { id: genreId, slug: `col-${tag}`, name: "T" } });
    await prisma.work.create({
      data: {
        id: works[0]!,
        title: "Winner",
        awards: [
          { name: "Prize A", result: "nominated", year: 2001 },
          { name: "Prize B", result: "won", year: 2002 },
        ],
      },
    });
    await prisma.work.create({
      data: {
        id: works[1]!,
        title: "Nominee",
        awards: [{ name: "Prize A", result: "nominated", year: 2003 }],
      },
    });
    await prisma.user.create({
      data: { id: adminId, email: `col-${tag}@example.test`, name: "Staff", role: "ADMIN" },
    });
    for (let i = 0; i < 4; i++) {
      const id = randomUUID();
      const slug = `col-${tag}-${i}`;
      await prisma.product.create({
        data: {
          id,
          slug,
          isbn: testIsbn(),
          workId: works[i % 2]!,
          genreId,
          title: `Shelf ${tag} ${i}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock: 3,
          isActive: i !== 3, // the last one is withdrawn
          createdAt: new Date(Date.now() + i * 1000),
        },
      });
      books.push({ id, slug });
    }
  }, 60_000);

  beforeEach(() => {
    invalidate.mockClear();
    signedIn = { id: adminId, role: "ADMIN" };
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.collection.deleteMany({ where: { id: { in: collectionIds } } });
      await prisma.product.deleteMany({ where: { id: { in: books.map((b) => b.id) } } });
      await prisma.work.deleteMany({ where: { id: { in: works } } });
      await prisma.user.deleteMany({ where: { id: adminId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const input = (over: Body = {}): Body => ({
    kind: "STAFF_PICKS",
    title: `Picks ${tag}`,
    slug: `picks-${tag}`,
    description: "",
    startsOn: "",
    endsOn: "",
    books: [
      { productId: books[1]!.id, note: "  Second first. " },
      { productId: books[0]!.id, note: "" },
      { productId: books[3]!.id, note: "" },
    ],
    ...over,
  });
  const create = async (over: Body = {}) => {
    const res = await api().post("/api/v1/admin/collections").send(input(over)).expect(201);
    const body = res.body as { id: string };
    collectionIds.push(body.id);
    return res.body as {
      id: string;
      live: boolean;
      books: { book: { slug: string; isActive: boolean }; note: string | null }[];
    };
  };

  it("admin only", async () => {
    signedIn = null;
    await api().get("/api/v1/admin/collections").expect(401);
    signedIn = { id: adminId, role: "CUSTOMER" };
    await api().post("/api/v1/admin/collections").send(input()).expect(403);
  });

  it("★ creates in staff's order; the public sees live ones with active books only", async () => {
    const created = await create();
    expect(created.live).toBe(true);
    expect(created.books.map((b) => [b.book.slug, b.note, b.book.isActive])).toEqual([
      [books[1]!.slug, "Second first.", true],
      [books[0]!.slug, null, true],
      [books[3]!.slug, null, false],
    ]);
    expect(invalidate.mock.calls).toEqual([[["collections"]]]);

    signedIn = null;
    const page = await api().get(`/api/v1/collections/picks-${tag}`).expect(200);
    expect(
      (page.body as { books: { book: { slug: string } }[] }).books.map((b) => b.book.slug),
    ).toEqual([books[1]!.slug, books[0]!.slug]);
    const list = await api().get("/api/v1/collections").expect(200);
    expect((list.body as { items: { slug: string }[] }).items.map((c) => c.slug)).toContain(
      `picks-${tag}`,
    );
  });

  it("shows a collection only inside its dates (Berlin days, both ends included)", async () => {
    const { id } = await create({
      slug: `season-${tag}`,
      kind: "SEASONAL",
      startsOn: "2030-12-01",
      endsOn: "2030-12-31",
    });
    const slugs = async (day: string) => (await service.live(day)).items.map((c) => c.slug);
    expect(await slugs("2030-11-30")).not.toContain(`season-${tag}`);
    expect(await slugs("2030-12-01")).toContain(`season-${tag}`);
    expect(await slugs("2030-12-31")).toContain(`season-${tag}`);
    expect(await slugs("2031-01-01")).not.toContain(`season-${tag}`);
    await expect(service.get(`season-${tag}`, "2031-01-01")).rejects.toThrow("No collection");

    signedIn = null;
    await api().get(`/api/v1/collections/season-${tag}`).expect(404); // not yet, today
    signedIn = { id: adminId, role: "ADMIN" };
    const admin = await api().get(`/api/v1/admin/collections/${id}`).expect(200);
    expect(admin.body).toMatchObject({ live: false, startsOn: "2030-12-01", endsOn: "2030-12-31" });
    expect(berlinToday(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("replaces fields and books on update; deletes", async () => {
    const { id } = await create({ slug: `edit-${tag}` });
    const updated = await api()
      .patch(`/api/v1/admin/collections/${id}`)
      .send(
        input({
          slug: `edit-${tag}`,
          title: "Renamed",
          books: [{ productId: books[2]!.id, note: "" }],
        }),
      )
      .expect(200);
    expect(updated.body).toMatchObject({ title: "Renamed", slug: `edit-${tag}` });
    expect((updated.body as { books: unknown[] }).books).toHaveLength(1);

    const list = await api().get("/api/v1/admin/collections").expect(200);
    const row = (list.body as { items: { id: string; bookCount: number }[] }).items.find(
      (c) => c.id === id,
    );
    expect(row?.bookCount).toBe(1);

    await api().delete(`/api/v1/admin/collections/${id}`).expect(204);
    await api().delete(`/api/v1/admin/collections/${id}`).expect(404);
    expect(await prisma.product.count({ where: { id: books[2]!.id } })).toBe(1);
  });

  it("refuses bad input with field errors", async () => {
    await create({ slug: `taken-${tag}` });
    const fields = async (body: Body, status: number) =>
      Object.keys(
        (
          (await api().post("/api/v1/admin/collections").send(body).expect(status)).body as {
            details: { fieldErrors: Record<string, string[]> };
          }
        ).details.fieldErrors,
      );
    expect(await fields(input({ slug: `taken-${tag}` }), 409)).toEqual(["slug"]);
    expect(
      await fields(input({ slug: `x-${tag}`, startsOn: "2030-02-01", endsOn: "2030-01-01" }), 400),
    ).toEqual(["endsOn"]);
    expect(
      await fields(
        input({
          slug: `y-${tag}`,
          books: [
            { productId: books[0]!.id, note: "" },
            { productId: books[0]!.id, note: "" },
          ],
        }),
        400,
      ),
    ).toEqual(["books"]);
    expect(
      await fields(
        input({ slug: `z-${tag}`, books: [{ productId: randomUUID(), note: "" }] }),
        400,
      ),
    ).toEqual(["books"]);
    expect(await fields(input({ slug: "Not A Slug" }), 400)).toEqual(["slug"]);
  });

  it("the database refuses what the API never writes", async () => {
    const bad = [
      { slug: `db-${tag}-1`, title: "" },
      { slug: `DB ${tag}`, title: "T" },
      {
        slug: `db-${tag}-2`,
        title: "T",
        startsOn: new Date("2030-02-01"),
        endsOn: new Date("2030-01-01"),
      },
    ];
    for (const data of bad) {
      await expect(
        prisma.collection.create({ data: { kind: "BOOK_CLUB", ...data } }),
      ).rejects.toThrow();
    }
  });

  it("books.list: awardWinner keeps wins (not nominations), sort=added puts the newest first", async () => {
    signedIn = null;
    const res = await api()
      .get(`/api/v1/books?genre=col-${tag}&awardWinner=true&limit=100`)
      .expect(200);
    expect((res.body as { items: { slug: string }[] }).items.map((b) => b.slug).sort()).toEqual(
      [books[0]!.slug, books[2]!.slug].sort(),
    );
    const added = await api()
      .get(`/api/v1/books?genre=col-${tag}&sort=added&limit=100`)
      .expect(200);
    expect((added.body as { items: { slug: string }[] }).items.map((b) => b.slug)).toEqual([
      books[2]!.slug,
      books[1]!.slug,
      books[0]!.slug,
    ]);
  });
});
