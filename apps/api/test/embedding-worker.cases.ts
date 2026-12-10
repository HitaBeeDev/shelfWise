import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { EmbeddingJobs } from "../src/embeddings/embedding.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmbeddingsQueue } from "../src/queues/embeddings.queue.js";
import { testIsbn } from "./setup/isbn.js";

export function embeddingWorkerCases() {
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
}
