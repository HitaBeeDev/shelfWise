import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { AdminAuthorsService } from "../src/modules/admin/catalog/admin-authors.service.js";
import { AdminBookEditor } from "../src/modules/admin/catalog/admin-book-editor.service.js";
import { AdminBooksService } from "../src/modules/admin/catalog/admin-books.service.js";
import { AdminWorksService } from "../src/modules/admin/catalog/admin-works.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { type EmbedBookJob, EMBEDDINGS_QUEUE } from "../src/queues/embeddings.queue.js";
import { adminBookInput } from "./admin-book-input.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let books: AdminBooksService;
  let editor: AdminBookEditor;
  let authors: AdminAuthorsService;
  let works: AdminWorksService;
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
    books = app.get(AdminBooksService);
    editor = app.get(AdminBookEditor);
    authors = app.get(AdminAuthorsService);
    works = app.get(AdminWorksService);
    queue = new Queue<EmbedBookJob>(EMBEDDINGS_QUEUE, {
      connection: { url: loadConfig().env.REDIS_URL },
    });
    await prisma.genre.create({ data: { id: genreId, slug: key, name: "Test" } });
  });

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

  const { bookInput } = adminBookInput(key, genreId);

  return {
    get app() {
      return app;
    },
    get authors() {
      return authors;
    },
    key,
    authorIds,
    bookInput,
    get editor() {
      return editor;
    },
    productIds,
    workIds,
    queuedFor,
    get works() {
      return works;
    },
    get books() {
      return books;
    },
    get prisma() {
      return prisma;
    },
  };
}
