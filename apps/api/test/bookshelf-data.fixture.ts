import { PrismaService } from "../src/prisma/prisma.service.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    otherWorkId,
    books,
    isbns,
    otherBook,
    hardcover,
    withdrawn,
    reader,
    other,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    otherWorkId: `${string}-${string}-${string}-${string}-${string}`;
    books: `${string}-${string}-${string}-${string}-${string}`[];
    isbns: string[];
    otherBook: `${string}-${string}-${string}-${string}-${string}`;
    hardcover: `${string}-${string}-${string}-${string}-${string}`;
    withdrawn: `${string}-${string}-${string}-${string}-${string}`;
    reader: `${string}-${string}-${string}-${string}-${string}`;
    other: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `bs-${tag}`, name: "BS genre" } });
  await prisma.work.createMany({
    data: [
      { id: workId, title: "BS" },
      { id: otherWorkId, title: "BS other" },
    ],
  });
  for (const [i, id] of books.entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `bs-${tag}-${i}`,
        isbn: isbns[i]!,
        workId: id === otherBook ? otherWorkId : workId,
        genreId,
        title: `BS ${i}`,
        description: "Bookshelf fixture",
        publisher: "Test",
        format: id === hardcover ? "HARDCOVER" : "PAPERBACK",
        language: "en",
        pages: id === hardcover ? 320 : 300,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 2,
        isActive: id !== withdrawn,
      },
    });
  }
  await prisma.user.createMany({
    data: [
      { id: reader, email: `bs-${tag}@example.test`, name: "Bea Reader" },
      { id: other, email: `bs-${tag}-2@example.test`, name: "O" },
    ],
  });
}

export async function clearTestData(
  prisma: PrismaService,
  users: string[],
  books: string[],
  workIds: string[],
  genreId: string,
): Promise<void> {
  await prisma.order.deleteMany({ where: { userId: { in: users } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  await prisma.product.deleteMany({ where: { id: { in: books } } });
  await prisma.work.deleteMany({ where: { id: { in: workIds } } });
  await prisma.genre.deleteMany({ where: { id: genreId } });
}
