import { createHash, randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";

import { AppModule } from "../src/app.module.js";
import { buildBookDocument, contentHash } from "../src/embeddings/book-document.js";
import { EmbeddingJobs } from "../src/embeddings/embedding.jobs.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { EMBEDDING_MODEL_KEY } from "../src/embeddings/model-id.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmbeddingsQueue, embedJobId } from "../src/queues/embeddings.queue.js";
import { QUEUES } from "../src/queues/queues.js";
import { testIsbn } from "./setup/isbn.js";

/*
 * Its own Redis database (7), like worker.e2e (6): the bulk re-embed below queues every
 * stale book in the shared Postgres and then removes the jobs it added, and the last test
 * runs a real worker. On the shared Redis database both reached other files' jobs while
 * those ran in parallel (admin-catalog's new-book job was removed or consumed, and it saw
 * 0 jobs). Set before anything reads the config (AppModule validates the env on boot).
 */
process.env.REDIS_URL = `${(process.env.REDIS_URL ?? "redis://localhost:6379").replace(/\/\d*$/, "")}/7`;

/**
 * Deterministic 384-dim vectors from the text, under the real model key (so the shared
 * database's staleness checks behave as with the real model). Only used through
 * `embed()` directly, never by a running worker, so it never writes other books' vectors.
 */
class FakeEmbeddings extends EmbeddingService {
  readonly model = EMBEDDING_MODEL_KEY;
  readonly dimensions = 384;
  calls = 0;
  protected embedBatch(texts: string[]): Promise<number[][]> {
    this.calls += texts.length;
    return Promise.resolve(
      texts.map((t) => {
        const bytes = createHash("sha256").update(t).digest();
        return Array.from({ length: 384 }, (_, i) => bytes[i % 32]! - 127.5);
      }),
    );
  }
}

/**
 * ★ Embedding jobs (CHECKLIST 15): the `embed-book` processor against Postgres, and the
 * bulk re-embed. Ends with the whole path through Redis and the worker, on the real model.
 */
describe("embedding jobs (database, Redis)", () => {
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

  const book = async (title = `Embed ${tag} ${books.length}`) => {
    const id = randomUUID();
    books.push(id);
    await prisma.product.create({
      data: {
        id,
        slug: `emb-${tag}-${books.length}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title,
        authorNames: "Test Author",
        description: "A quiet novel about a lighthouse keeper.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 3,
        tags: ["sea"],
      },
    });
    return id;
  };
  const stored = async (id: string) => {
    const [row] = await prisma.$queryRaw<
      { model: string; contentHash: string; dims: number; first: number }[]
    >`
      SELECT model, content_hash AS "contentHash", vector_dims(embedding) AS dims,
             (embedding::real[])[1] AS first
      FROM product_embeddings WHERE product_id = ${id}::uuid`;
    return row ?? null;
  };
  const currentHash = async (id: string) => {
    const p = await prisma.product.findUniqueOrThrow({
      where: { id },
      select: { title: true, subtitle: true, authorNames: true, tags: true, description: true },
    });
    return contentHash(buildBookDocument(p));
  };

  it("★ embeds a new book: the vector with its model and the hash of its text", async () => {
    const id = await book();
    expect(await jobs.embed(id)).toBe("embedded");
    expect(await stored(id)).toMatchObject({
      model: EMBEDDING_MODEL_KEY,
      contentHash: await currentHash(id),
      dims: 384,
    });
  });

  it("re-embeds after the text changed, and skips a book whose vector is current", async () => {
    const id = await book();
    await jobs.embed(id);
    const before = await stored(id);
    const calls = fake.calls;
    expect(await jobs.embed(id)).toBe("unchanged");
    expect(fake.calls).toBe(calls); // the model wasn't even asked

    await prisma.product.update({ where: { id }, data: { title: `Renamed ${tag}` } });
    expect(await jobs.embed(id)).toBe("embedded");
    const after = await stored(id);
    expect(after!.contentHash).toBe(await currentHash(id));
    expect(after!.contentHash).not.toBe(before!.contentHash);
    expect(after!.first).not.toBe(before!.first);
  });

  it("re-embeds every vector from another model", async () => {
    const id = await book();
    await jobs.embed(id);
    await prisma.$executeRaw`
      UPDATE product_embeddings SET model = 'old-model@64' WHERE product_id = ${id}::uuid`;
    expect(await app.get(EmbeddingsQueue).enqueueIfChanged([id])).toEqual([id]);
    expect(await jobs.embed(id)).toBe("embedded");
    expect((await stored(id))!.model).toBe(EMBEDDING_MODEL_KEY);
  });

  it("a job queued before an edit embeds the text as it is now", async () => {
    const id = await book();
    const queuedHash = await currentHash(id);
    await prisma.product.update({ where: { id }, data: { description: "Rewritten blurb." } });
    await jobs.run({ name: "embed-book", data: { productId: id, contentHash: queuedHash } });
    expect((await stored(id))!.contentHash).toBe(await currentHash(id));
  });

  it("is done for a deleted book", async () => {
    expect(await jobs.embed(randomUUID())).toBe("deleted");
  });

  it("★ the bulk re-embed queues exactly the books without a current vector", async () => {
    const raw = new Queue(QUEUES.embeddings, { connection: { url: process.env.REDIS_URL! } });
    try {
      const fresh = await book();
      const current = await book();
      await jobs.embed(current);
      const before = new Set((await raw.getJobs(["waiting", "prioritized"])).map((j) => j.id));
      const { books: checked, queued } = await app.get(EmbeddingsQueue).enqueueAll(50);
      // The bulk run also queued other test files' stale books (Postgres is shared): remove
      // those at once, or the real-model worker below would overwrite their hand-made test
      // vectors mid-test. Only this file's queue (its own Redis database) is touched.
      const added = (await raw.getJobs(["waiting", "prioritized"])).filter(
        (j) => !before.has(j.id) && (j.data as { productId: string }).productId !== fresh,
      );
      await Promise.all(added.map((j) => j.remove()));
      expect(checked).toBeGreaterThanOrEqual(2);
      expect(queued).toBeGreaterThanOrEqual(1);
      expect(await raw.getJob(embedJobId(fresh, await currentHash(fresh)))).toBeDefined();
      expect(await raw.getJob(embedJobId(current, await currentHash(current)))).toBeUndefined();
      await raw.remove(embedJobId(fresh, await currentHash(fresh)));
    } finally {
      await raw.close();
    }
  });
});

/** The whole path on the real model: a queued edit → the worker → a stored vector. */
describe("embedding worker, real model (database, Redis)", () => {
  it("★ embeds a queued book in the worker", async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = await module.init();
    const prisma = app.get(PrismaService);
    const tag = randomUUID().slice(0, 8);
    const [genreId, workId, id] = [randomUUID(), randomUUID(), randomUUID()];
    try {
      await prisma.genre.create({ data: { id: genreId, slug: `embw-${tag}`, name: "T" } });
      await prisma.work.create({ data: { id: workId, title: "W" } });
      await prisma.product.create({
        data: {
          id,
          slug: `embw-${tag}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `Lighthouse ${tag}`,
          authorNames: "Test Author",
          description: "A quiet novel about a lighthouse keeper.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1299,
          stock: 3,
        },
      });
      app.get(EmbeddingJobs).start();
      expect(await app.get(EmbeddingsQueue).enqueueIfChanged([id])).toEqual([id]);

      let dims: number | null = null;
      for (let i = 0; i < 120 && dims === null; i++) {
        const [row] = await prisma.$queryRaw<{ dims: number }[]>`
          SELECT vector_dims(embedding) AS dims FROM product_embeddings
          WHERE product_id = ${id}::uuid`;
        if (row) dims = row.dims;
        else await new Promise((r) => setTimeout(r, 250));
      }
      expect(dims).toBe(384);
      // Unit length: comparable with the seed's vectors and search queries.
      const [{ norm }] = await prisma.$queryRaw<[{ norm: number }]>`
        SELECT vector_norm(embedding) AS norm FROM product_embeddings
        WHERE product_id = ${id}::uuid`;
      expect(norm).toBeCloseTo(1, 4);
    } finally {
      await prisma.product.deleteMany({ where: { id } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
      await app.close();
    }
  }, 120_000);
});
