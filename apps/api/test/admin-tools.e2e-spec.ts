import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  authorSearchResponseSchema,
  inventoryRowSchema,
  isbnLookupResponseSchema,
  searchInsightsSchema,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { AdminSearchInsightsService } from "../src/modules/admin/admin-search-insights.service.js";
import {
  OpenLibraryClient,
  OpenLibraryUnavailableError,
} from "../src/modules/open-library/open-library.client.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";
import { RedisService } from "../src/redis/redis.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ The admin tools (CHECKLIST 18): stock edits, search insights, the author picker and
 * "Fill from ISBN", over HTTP against Postgres and Redis. Open Library is a recording
 * fake; the cache and stock-check queue are recorders.
 */
describe("admin tools (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  const authorIds: string[] = [randomUUID(), randomUUID(), randomUUID()];
  const logIds: string[] = [];
  const isbnKeys: string[] = [];
  let role: "ADMIN" | "CUSTOMER" = "ADMIN";

  const checks: string[][] = [];
  const invalidated: string[][] = [];
  /** Open Library's answers by path; a function may throw (Open Library down). */
  const openLibrary = new Map<string, unknown>();
  const requested: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(OpenLibraryClient)
      .useValue({
        getJson: (path: string) => {
          requested.push(path);
          const answer = openLibrary.get(path);
          if (answer instanceof Error) return Promise.reject(answer);
          return Promise.resolve(answer ?? null);
        },
      })
      .overrideProvider(InventoryQueue)
      .useValue({
        enqueueStockCheck: (ids: string[]) => (checks.push([...ids]), Promise.resolve()),
      })
      .overrideProvider(CacheInvalidationService)
      .useValue({
        invalidate: (tags: string[]) => (invalidated.push([...tags]), Promise.resolve()),
      })
      .compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => ({ id: randomUUID(), role })));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await app.get(RedisService).ping(); // connect now: the first command after boot skips the cache

    await prisma.genre.create({ data: { id: genreId, slug: `admin-tools-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.product.create({
      data: {
        id: book,
        slug: `admin-tools-${tag}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Admin tools ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1000,
        stock: 0,
        lowStockThreshold: 3,
      },
    });
    const names = [`Quillon Varbeck ${tag}`, `Quillon Varbecker ${tag}`, `Ottilie Quillon ${tag}`];
    await prisma.author.createMany({
      data: authorIds.map((id, i) => ({ id, slug: `admin-tools-${tag}-${i}`, name: names[i]! })),
    });
  }, 60_000);

  beforeEach(() => {
    role = "ADMIN";
    checks.length = 0;
    invalidated.length = 0;
    requested.length = 0;
    openLibrary.clear();
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.searchLog.deleteMany({ where: { id: { in: logIds } } });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.author.deleteMany({ where: { id: { in: authorIds } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    const redis = app?.get(RedisService);
    if (redis?.isReady && isbnKeys.length) await redis.del(...isbnKeys);
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  it("★ admins only", async () => {
    role = "CUSTOMER";
    await api()
      .patch(`/api/v1/admin/inventory/${book}`)
      .send({ mode: "add", quantity: 1 })
      .expect(403);
    await api().get("/api/v1/admin/search-insights").expect(403);
    await api().get("/api/v1/admin/authors?q=x").expect(403);
    await api().get("/api/v1/admin/isbn/9780140185850").expect(403);
  });

  describe("PATCH /admin/inventory/:productId", () => {
    const patch = (body: object, id: string = book) =>
      api().patch(`/api/v1/admin/inventory/${id}`).send(body);

    it("★ restocks, corrects and sets the threshold; then refreshes pages and checks stock", async () => {
      const added = inventoryRowSchema.parse(
        (await patch({ mode: "add", quantity: 5 }).expect(200)).body,
      );
      expect(added).toMatchObject({ id: book, stock: 5, lowStockThreshold: 3, reserved: 0 });
      // Back in stock: the check sends the back-in-stock emails; the book's pages refresh.
      expect(checks).toEqual([[book]]);
      expect(invalidated[0]).toContain(`book:admin-tools-${tag}`);

      expect((await patch({ mode: "set", stock: 2 }).expect(200)).body).toMatchObject({ stock: 2 });
      expect(
        (await patch({ mode: "threshold", lowStockThreshold: 1 }).expect(200)).body,
      ).toMatchObject({
        stock: 2,
        lowStockThreshold: 1,
      });
      expect(checks).toHaveLength(3);
    });

    it("★ adds atomically: concurrent restocks all count", async () => {
      await patch({ mode: "set", stock: 0 }).expect(200);
      await Promise.all(
        Array.from({ length: 10 }, () => patch({ mode: "add", quantity: 1 }).expect(200)),
      );
      expect((await prisma.product.findUniqueOrThrow({ where: { id: book } })).stock).toBe(10);
    });

    it("rejects a bad body (400) and an unknown book (404)", async () => {
      await patch({ mode: "add", quantity: 0 }).expect(400);
      await patch({ mode: "set", stock: -1 }).expect(400);
      await patch({ mode: "explode" }).expect(400);
      await patch({ mode: "add", quantity: 1 }, randomUUID()).expect(404);
      await patch({ mode: "add", quantity: 1 }, "not-an-id").expect(404);
      expect(checks).toEqual([]);
    });
  });

  describe("GET /admin/search-insights", () => {
    const NOW = new Date("2399-03-10T12:00:00Z");
    const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);

    beforeAll(async () => {
      const log = (
        query: string,
        results: number,
        clicked: boolean,
        latencyMs: number,
        at: Date,
      ) => {
        const id = randomUUID();
        logIds.push(id);
        const resultIds = Array.from({ length: results }, () => randomUUID());
        return {
          id,
          query,
          parsedFilters: {},
          resultIds,
          clickedId: clicked ? resultIds[0]! : null,
          latencyMs,
          createdAt: at,
        };
      };
      await prisma.searchLog.createMany({
        data: [
          log("like 1984", 10, true, 40, hoursAgo(1)),
          log("Like 1984 ", 10, false, 60, hoursAgo(2)), // the same query, typed differently
          log("like  1984", 10, true, 50, hoursAgo(3)),
          log("cosy crime", 8, false, 30, hoursAgo(4)),
          log("xqzw", 0, false, 20, hoursAgo(5)),
          log("xqzw", 0, false, 1000, hoursAgo(6)),
          log("old query", 5, true, 10, hoursAgo(24 * 8)), // outside 7 days
        ],
      });
    });

    it("answers in the contract's shape", async () => {
      searchInsightsSchema.parse(
        (await api().get("/api/v1/admin/search-insights?days=7").expect(200)).body,
      );
      await api().get("/api/v1/admin/search-insights?days=0").expect(400);
    });

    it("★ groups queries regardless of case and spaces; counts clicks and empty results", async () => {
      const insights = await app.get(AdminSearchInsightsService).insights(7, NOW);
      expect(insights.totalSearches).toBe(6);
      expect(insights.clickThroughRate).toBeCloseTo(2 / 6);
      expect(insights.zeroResultRate).toBeCloseTo(2 / 6);
      expect(insights.topQueries[0]).toEqual({
        query: "like 1984",
        count: 3,
        clickThroughRate: 2 / 3,
      });
      expect(insights.zeroResultQueries).toEqual([{ query: "xqzw", count: 2 }]);
      expect(insights.p95LatencyMs).toBeGreaterThan(60); // the slow one pulls the tail up
      expect((await app.get(AdminSearchInsightsService).insights(30, NOW)).totalSearches).toBe(7);
    });
  });

  describe("GET /admin/authors", () => {
    const search = async (q: string) =>
      authorSearchResponseSchema
        .parse(
          (
            await api()
              .get(`/api/v1/admin/authors?q=${encodeURIComponent(q)}`)
              .expect(200)
          ).body,
        )
        .items.filter((a) => authorIds.includes(a.id))
        .map((a) => a.name);

    it("★ puts the exact name first, then names containing it", async () => {
      // Then close spellings: "Ottilie Quillon" shares a name, so it may follow.
      expect((await search(`Quillon Varbeck ${tag}`)).slice(0, 2)).toEqual([
        `Quillon Varbeck ${tag}`,
        `Quillon Varbecker ${tag}`,
      ]);
      expect((await search(`quillon`)).length).toBe(3);
    });

    it("★ tolerates a typo", async () => {
      expect((await search(`Quilon Varbeck ${tag}`))[0]).toBe(`Quillon Varbeck ${tag}`);
    });

    it("needs a query", async () => {
      await api().get("/api/v1/admin/authors").expect(400);
    });
  });

  describe("GET /admin/isbn/:isbn", () => {
    /** A fresh valid ISBN per test, so the real Redis cache never answers from another run. */
    const fresh = () => {
      const isbn = testIsbn();
      isbnKeys.push(`isbn-lookup:v1:${isbn}`);
      return isbn;
    };
    const books = (isbn: string) => `/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=details`;
    const lookup = (isbn: string) => api().get(`/api/v1/admin/isbn/${isbn}`);

    it("★ fills the form from the edition, then answers from the cache", async () => {
      const isbn = fresh();
      openLibrary.set(books(isbn), {
        [`ISBN:${isbn}`]: {
          details: {
            title: "Kafka am Strand",
            number_of_pages: 640,
            publish_date: "2006",
            publishers: ["DuMont"],
            covers: [123],
            authors: [{ name: "Haruki Murakami" }],
            description: "Ein Roman.",
          },
        },
      });
      const first = isbnLookupResponseSchema.parse((await lookup(isbn).expect(200)).body);
      expect(first).toEqual({
        title: "Kafka am Strand",
        pages: 640,
        publishedYear: 2006,
        publisher: "DuMont",
        coverId: 123,
        authorNames: ["Haruki Murakami"],
        description: "Ein Roman.",
      });
      expect(requested).toEqual([books(isbn)]); // one request: nothing missing
      expect((await lookup(isbn).expect(200)).body).toEqual(first);
      expect(requested).toHaveLength(1); // cached
    });

    it("takes the description from the work and the authors from the search index when missing", async () => {
      const isbn = fresh();
      openLibrary.set(books(isbn), {
        [`ISBN:${isbn}`]: { details: { title: "1984", works: [{ key: "/works/OL1168083W" }] } },
      });
      openLibrary.set("/works/OL1168083W.json", { description: { value: "Big Brother." } });
      openLibrary.set(`/search.json?isbn=${isbn}&fields=author_name&limit=1`, {
        docs: [{ author_name: ["George Orwell"] }],
      });
      expect((await lookup(isbn).expect(200)).body).toEqual({
        title: "1984",
        authorNames: ["George Orwell"],
        description: "Big Brother.",
      });
      expect(requested).toHaveLength(3);
    });

    it("accepts an ISBN-10 with dashes", async () => {
      openLibrary.set(books("9783423717588"), {
        "ISBN:9783423717588": { details: { title: "Ein Buch", authors: [{ name: "A" }] } },
      });
      isbnKeys.push("isbn-lookup:v1:9783423717588");
      expect((await lookup("3-423-71758-0").expect(200)).body).toMatchObject({ title: "Ein Buch" });
    });

    it("★ 404 when Open Library has no such edition (and remembers it), 400 for a non-ISBN", async () => {
      const isbn = fresh();
      await lookup(isbn).expect(404); // the fake answers {} / null: unknown
      await lookup(isbn).expect(404);
      expect(requested).toEqual([books(isbn)]);
      await lookup("12345").expect(400);
      await lookup(`${isbn.slice(0, 12)}${(Number(isbn[12]) + 1) % 10}`).expect(400);
    });

    it("★ 502 when Open Library is down, and nothing cached, so a retry asks again", async () => {
      const isbn = fresh();
      openLibrary.set(books(isbn), new OpenLibraryUnavailableError("Open Library answered 503"));
      await lookup(isbn).expect(502);
      openLibrary.set(books(isbn), { [`ISBN:${isbn}`]: { details: { title: "Back" } } });
      expect((await lookup(isbn).expect(200)).body).toMatchObject({ title: "Back" });
    });
  });
});
