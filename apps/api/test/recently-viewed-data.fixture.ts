import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    books,
    reader,
    other,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    books: `${string}-${string}-${string}-${string}-${string}`[];
    reader: `${string}-${string}-${string}-${string}-${string}`;
    other: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `rv-${tag}`, name: "RV" } });
  await prisma.work.create({ data: { id: workId, title: "RV" } });
  for (const [i, id] of books.entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `rv-${tag}-${i}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `RV ${i}`,
        description: "Recently viewed fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 1,
      },
    });
  }
  await prisma.user.createMany({
    data: [
      { id: reader, email: `rv-${tag}@example.test`, name: "R" },
      { id: other, email: `rv-${tag}-o@example.test`, name: "O" },
    ],
  });
}
