import { upsertEmbedding } from "../src/embeddings/store.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    key,
    workId,
    near,
    vec,
    model,
    far,
    oldModel,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    key: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    near: `${string}-${string}-${string}-${string}-${string}`[];
    vec: (main: number, tilt: number) => number[];
    model: string;
    far: `${string}-${string}-${string}-${string}-${string}`[];
    oldModel: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: key, name: "Test" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  const rows = [
    ...near.map((id, i) => ({ id, price: 2000, v: vec(0, 0.01 + i * 0.001), m: model })),
    ...far.map((id, i) => ({ id, price: 900, v: vec(0, 1.2 + i * 0.1), m: model })),
    { id: oldModel, price: 900, v: vec(0, 0), m: "old/model" },
  ];
  for (const [i, row] of rows.entries()) {
    await prisma.product.create({
      data: {
        id: row.id,
        slug: `${key}-${i}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Vector ${i}`,
        description: "Private vector search fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: row.price,
        stock: 1,
      },
    });
    // Upsert: a worker from another test file may have embedded the book already.
    await upsertEmbedding(prisma, {
      productId: row.id,
      vector: row.v,
      model: row.m,
      contentHash: "0".repeat(64),
    });
  }
}
