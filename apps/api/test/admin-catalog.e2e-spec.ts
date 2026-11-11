import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { BookInput } from "@shelfwise/shared";
import { Queue } from "bullmq";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { AdminCatalogService } from "../src/modules/admin/admin-catalog.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { type EmbedBookJob, EMBEDDINGS_QUEUE } from "../src/queues/embeddings.queue.js";

/** ISBN-13 with a valid check digit from 12 random digits after 978. */
function randomIsbn(): string {
  const body = `978${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return `${body}${(10 - (sum % 10)) % 10}`;
}

/** Admin catalog writes against Postgres, through the service (routes are guarded until Phase 10). */
describe("admin catalog (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: AdminCatalogService;
  let queue: Queue<EmbedBookJob>;
  const key = `admin-test-${randomUUID()}`;
  const genreId = randomUUID();
  const authorIds: string[] = [];
  const workIds: string[] = [];
  const productIds: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    admin = app.get(AdminCatalogService);
    queue = new Queue<EmbedBookJob>(EMBEDDINGS_QUEUE, {
      connection: { url: loadConfig().env.REDIS_URL },
    });
    await prisma.genre.create({ data: { id: genreId, slug: key, name: "Test" } });
  });

  /** This test's books' jobs in the embeddings queue (other tests may queue too). */
  async function queuedFor(productId: string) {
    const jobs = await queue.getJobs(["waiting", "delayed", "prioritized"]);
    return jobs.filter((job) => job.data.productId === productId);
  }

  afterAll(async () => {
    if (queue) {
      const jobs = await queue.getJobs(["waiting", "delayed", "prioritized"]);
      await Promise.all(
        jobs.filter((job) => productIds.includes(job.data.productId)).map((job) => job.remove()),
      );
      await queue.close();
    }
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: productIds } } });
      await prisma.work.deleteMany({ where: { id: { in: workIds } } });
      await prisma.author.deleteMany({ where: { id: { in: authorIds } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const bookInput = (authorId: string, overrides: Partial<BookInput> = {}): BookInput => ({
    isbn: randomIsbn(),
    work: { title: `${key} work` },
    title: `${key} Lächeln`,
    subtitle: null,
    description: "Admin test fixture",
    authors: [{ authorId, role: "AUTHOR" }],
    format: "PAPERBACK",
    pages: 200,
    language: "de",
    publishedYear: 2001,
    publisher: "Test",
    genreId,
    tags: ["test"],
    priceCents: 1200,
    stock: 3,
    lowStockThreshold: 1,
    isActive: true,
    coverId: null,
    customCover: null,
    ...overrides,
  });

  it("guards every admin route until auth exists", async () => {
    await request(app.getHttpServer()).post("/api/v1/admin/works").send({}).expect(401);
    await request(app.getHttpServer()).delete(`/api/v1/admin/books/${randomUUID()}`).expect(401);
  });

  it("creates, edits, renames and deactivates a book", async () => {
    const author = await admin.createAuthor({ name: `${key} Anna Müller`, bio: null });
    const translator = await admin.createAuthor({ name: `${key} Ben Ott`, bio: "Bio" });
    authorIds.push(author.id, translator.id);
    expect(author.slug).toBe(`${key}-anna-mueller`);

    const input = bookInput(author.id);
    const book = await admin.createBook(input);
    productIds.push(book.id);
    workIds.push(book.workId);
    expect(book).toMatchObject({
      slug: `${key}-laecheln-paperback`,
      isbn: input.isbn,
      authorNames: author.name,
      lowStockThreshold: 1,
      isActive: true,
      customCover: null,
    });

    // A new book has no vector yet: one job. A price edit leaves the text alone.
    expect(await queuedFor(book.id)).toHaveLength(1);
    await admin.updateBook(book.id, { priceCents: 1300 });
    expect(await queuedFor(book.id)).toHaveLength(1);
    await admin.updateBook(book.id, { description: "A new description" });
    expect(await queuedFor(book.id)).toHaveLength(2);

    // Same title and format again: the slug falls back to the ISBN's last 4 digits.
    const work = await admin.createWork({ title: `${key} work 2`, firstPublishedYear: 1987 });
    workIds.push(work.id);
    const twin = await admin.createBook(bookInput(author.id, { work: { id: work.id } }));
    productIds.push(twin.id);
    expect(twin.slug).toMatch(new RegExp(`^${key}-laecheln-paperback-\\d{4}$`));
    expect(twin.workId).toBe(work.id);

    await expect(
      admin.createBook(bookInput(author.id, { isbn: input.isbn })),
    ).rejects.toMatchObject({ status: 409 });

    const cover = { url: "https://example.com/c.jpg", publicId: `${key}-cover`, alt: "Cover" };
    const edited = await admin.updateBook(book.id, {
      priceCents: 1400,
      authors: [
        { authorId: author.id, role: "AUTHOR" },
        { authorId: translator.id, role: "TRANSLATOR" },
      ],
      customCover: cover,
    });
    expect(edited).toMatchObject({
      slug: book.slug,
      priceCents: 1400,
      authorNames: `${author.name}, ${translator.name}`,
      customCover: cover,
      coverUrl: cover.url,
    });
    expect(edited.authors.map((a) => a.role)).toEqual(["AUTHOR", "TRANSLATOR"]);

    await admin.updateAuthor(translator.id, { name: `${key} Ben Otto` });
    expect((await admin.getBook(book.id)).authorNames).toBe(`${author.name}, ${key} Ben Otto`);

    expect((await admin.updateBook(book.id, { customCover: null })).customCover).toBeNull();

    await request(app.getHttpServer()).get(`/api/v1/books/${book.slug}`).expect(200);
    await admin.deactivateBook(book.id);
    expect((await admin.getBook(book.id)).isActive).toBe(false);
    await request(app.getHttpServer()).get(`/api/v1/books/${book.slug}`).expect(404);
  });
});
