import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    book,
    authorIds,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    book: `${string}-${string}-${string}-${string}-${string}`;
    authorIds: string[];
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `admin-tools-${tag}`, name: "T" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  await prisma.product.create({
    data: {
      id: book,
      slug: `admin-tools-${tag}`,
      isbn: testIsbn(),
      workId,
      genreId,
      title: `Admin tools ${tag}`,
      authorNames: "Test Author",
      description: "A test book.",
      publisher: "Test",
      format: "PAPERBACK",
      language: "de",
      pages: 200,
      publishedYear: 2020,
      priceCents: 1000,
      stock: 0,
      lowStockThreshold: 3,
    },
  });
  const names = [`Quillon Varbeck ${tag}`, `Quillon Varbecker ${tag}`, `Ottilie Quillon ${tag}`];
  await prisma.author.createMany({
    data: authorIds.map((id, i) => ({ id, slug: `admin-tools-${tag}-${i}`, name: names[i]! })),
  });
}
