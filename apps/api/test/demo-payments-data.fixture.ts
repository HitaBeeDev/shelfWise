import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    userId,
    email,
    book,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    userId: `${string}-${string}-${string}-${string}-${string}`;
    email: string;
    book: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `demo-pay-${tag}`, name: "Test" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  await prisma.user.create({ data: { id: userId, email, name: "Demo Pay" } });
  await prisma.product.create({
    data: {
      id: book,
      slug: `demo-pay-${tag}`,
      isbn: testIsbn(),
      workId,
      genreId,
      title: `Demo pay ${tag}`,
      authorNames: "Test Author",
      description: "A test book.",
      publisher: "Test",
      format: "PAPERBACK",
      language: "de",
      pages: 200,
      publishedYear: 2020,
      priceCents: 1600,
      stock: 50,
    },
  });
}
