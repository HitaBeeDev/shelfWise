import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    books,
    german,
    withdrawn,
    reader,
    other,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    books: `${string}-${string}-${string}-${string}-${string}`[];
    german: `${string}-${string}-${string}-${string}-${string}`;
    withdrawn: `${string}-${string}-${string}-${string}-${string}`;
    reader: `${string}-${string}-${string}-${string}-${string}`;
    other: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `wl-${tag}`, name: "WL genre" } });
  await prisma.work.create({ data: { id: workId, title: "WL" } });
  for (const [i, id] of books.entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `wl-${tag}-${i}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `WL ${i}`,
        description: "Wishlist fixture",
        publisher: "Test",
        format: i === 1 ? "HARDCOVER" : "PAPERBACK",
        language: id === german ? "de" : "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000 + i * 1000,
        stock: 2,
        isActive: id !== withdrawn,
      },
    });
  }
  await prisma.user.createMany({
    data: [
      { id: reader, email: `wl-${tag}@example.test`, name: "Wanda Reader" },
      { id: other, email: `wl-${tag}-2@example.test`, name: "O" },
    ],
  });
}
