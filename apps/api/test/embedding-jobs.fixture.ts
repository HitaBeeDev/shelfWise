import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";

import { AppModule } from "../src/app.module.js";
import { EmbeddingJobs } from "../src/embeddings/embedding.jobs.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { QUEUES } from "../src/queues/queues.js";
import { embeddingBookData } from "./embedding-book-data.fixture.js";
import { FakeEmbeddings } from "./fake-embeddings.fixture.js";

export function setupEmbeddingJobs() {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let jobs: EmbeddingJobs;
  const fake = new FakeEmbeddings();
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const books: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmbeddingService)
      .useValue(fake)
      .compile();
    app = await module.init();
    prisma = app.get(PrismaService);
    jobs = app.get(EmbeddingJobs);
    // This file's own queue: drop anything a crashed earlier run left for the real worker.
    const leftover = new Queue(QUEUES.embeddings, { connection: { url: process.env.REDIS_URL! } });
    await leftover.obliterate({ force: true });
    await leftover.close();
    await prisma.genre.create({ data: { id: genreId, slug: `emb-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  return {
    ...embeddingBookData(() => prisma, tag, books, genreId, workId),
    fake,
    tag,
    get app() {
      return app;
    },
    get prisma() {
      return prisma;
    },
    get jobs() {
      return jobs;
    },
  };
}

export type EmbeddingJobsFixture = ReturnType<typeof setupEmbeddingJobs>;
