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
      a: `${string}-${string}-${string}-${string}-${string}`;
      b: `${string}-${string}-${string}-${string}-${string}`;
    };
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `ended-${tag}`, name: "Test" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  for (const [name, id] of Object.entries(books)) {
    await prisma.product.create({
      data: {
        id,
        slug: `ended-${tag}-${name}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Ended ${name} ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 10,
      },
    });
  }
}
