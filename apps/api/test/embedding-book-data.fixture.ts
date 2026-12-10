import { randomUUID } from "node:crypto";

import { buildBookDocument, contentHash } from "../src/embeddings/book-document.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function embeddingBookData(
  getPrisma: () => PrismaService,
  tag: string,
  books: string[],
  genreId: string,
  workId: string,
) {
  const book = async (title = `Embed ${tag} ${books.length}`) => {
    const id = randomUUID();
    books.push(id);
    await getPrisma().product.create({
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
    const [row] = await getPrisma().$queryRaw<
      { model: string; contentHash: string; dims: number; first: number }[]
    >`
      SELECT model, content_hash AS "contentHash", vector_dims(embedding) AS dims,
             (embedding::real[])[1] AS first
      FROM product_embeddings WHERE product_id = ${id}::uuid`;
    return row ?? null;
  };
  const currentHash = async (id: string) => {
    const p = await getPrisma().product.findUniqueOrThrow({
      where: { id },
      select: { title: true, subtitle: true, authorNames: true, tags: true, description: true },
    });
    return contentHash(buildBookDocument(p));
  };

  return { book, stored, currentHash };
}
