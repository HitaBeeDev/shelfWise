import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    books,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    books: {
      plenty: `${string}-${string}-${string}-${string}-${string}`;
      few: `${string}-${string}-${string}-${string}-${string}`;
      other: `${string}-${string}-${string}-${string}-${string}`;
    };
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `merge-${tag}`, name: "Merge" } });
  await prisma.work.create({ data: { id: workId, title: `Merge ${tag}` } });
  for (const [key, id] of Object.entries(books)) {
    await prisma.product.create({
      data: {
        id,
        slug: `merge-${tag}-${key}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Merge ${key} ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: key === "few" ? "HARDCOVER" : "PAPERBACK",
        language: key === "other" ? "en" : "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: key === "few" ? 2 : 10,
      },
    });
  }
}
