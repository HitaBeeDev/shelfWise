import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    book,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    book: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `admin-orders-${tag}`, name: "T" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  await prisma.product.create({
    data: {
      id: book,
      slug: `admin-orders-${tag}`,
      isbn: testIsbn(),
      workId,
      genreId,
      title: `Admin orders ${tag}`,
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
