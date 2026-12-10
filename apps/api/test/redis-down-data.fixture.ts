import type { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    slug,
    workId,
    tag,
    bookId,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    slug: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    bookId: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug, name: "RD" } });
  await prisma.work.create({ data: { id: workId, title: `RD ${tag}` } });
  await prisma.product.create({
    data: {
      id: bookId,
      slug,
      isbn: testIsbn(),
      workId,
      genreId,
      title: `RD ${tag}`,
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
