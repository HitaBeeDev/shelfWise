import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    users,
    book,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    users: `${string}-${string}-${string}-${string}-${string}`[];
    book: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `status-${tag}`, name: "Test" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  for (const [i, id] of users.entries()) {
    await prisma.user.create({
      data: { id, email: `status-${tag}-${i}@example.test`, name: "U" },
    });
  }
  await prisma.product.create({
    data: {
      id: book,
      slug: `status-${tag}`,
      isbn: testIsbn(),
      workId,
      genreId,
      title: `Status ${tag}`,
      authorNames: "Test Author",
      description: "A test book.",
      publisher: "Test",
      format: "PAPERBACK",
      language: "de",
      pages: 200,
      publishedYear: 2020,
      priceCents: 1299,
      stock: 50,
    },
  });
}
