import { randomUUID } from "node:crypto";

import { upsertEmbedding } from "../src/embeddings/store.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function personalShelvesBooks(
  prisma: PrismaService,
  book: Record<string, string>,
  tag: string,
  genreId: string,
  model: string,
) {
  /** Unit vector along `axis`, tilted toward `axis + 1` by `tilt` radians. */
  const vec = (axis: number, tilt = 0) => {
    const v = Array.from({ length: 384 }, () => 0);
    v[axis] = Math.cos(tilt);
    v[axis + 1] = Math.sin(tilt);
    return v;
  };

  const addBook = async (
    key: string,
    workId: string,
    vector: number[],
    over: { language?: string; stock?: number; authorId?: string } = {},
  ) => {
    const id = randomUUID();
    book[key] = id;
    await prisma.product.create({
      data: {
        id,
        slug: `ps-${tag}-${key.toLowerCase()}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `PS ${key}`,
        description: "Personal shelves fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: over.language ?? "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: over.stock ?? 3,
        ...(over.authorId && {
          authors: { create: { authorId: over.authorId, role: "AUTHOR", position: 0 } },
        }),
      },
    });
    await upsertEmbedding(prisma, {
      productId: id,
      vector,
      model,
      contentHash: "0".repeat(64),
    });
  };

  return { addBook, vec };
}

export function personalShelfWorkIds() {
  return {
    s1: randomUUID(),
    s2: randomUUID(),
    s3: randomUUID(),
    byA: randomUUID(),
    viewed: randomUUID(),
    nearViewed: randomUUID(),
    nearBought: randomUUID(),
    unrelated: randomUUID(),
  };
}
