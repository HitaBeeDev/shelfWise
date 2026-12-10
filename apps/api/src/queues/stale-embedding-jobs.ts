import { booksToEmbed } from "../embeddings/staleness.js";
import type { PrismaService } from "../prisma/prisma.service.js";

export async function staleEmbeddingJobs(
  products: PrismaService["product"],
  ids: string[],
  model: string,
) {
  const books = await products.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      title: true,
      subtitle: true,
      authorNames: true,
      tags: true,
      description: true,
      embedding: { select: { contentHash: true, model: true } },
    },
  });
  const stored = new Map(
    books.flatMap((book) => (book.embedding ? [[book.id, book.embedding] as const] : [])),
  );
  return booksToEmbed(books, stored, model).map((todo) => ({
    productId: todo.id,
    contentHash: todo.hash,
  }));
}
