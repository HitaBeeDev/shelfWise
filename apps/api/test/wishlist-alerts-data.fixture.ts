import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    paperback,
    hardcover,
    userId,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    paperback: `${string}-${string}-${string}-${string}-${string}`;
    hardcover: `${string}-${string}-${string}-${string}-${string}`;
    userId: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `wla-${tag}`, name: "T" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  for (const [i, id] of [paperback, hardcover].entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `wla-${tag}-${i}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Alert ${tag} ${i}`,
        authorNames: "A",
        description: "Wishlist alert fixture",
        publisher: "Test",
        format: i === 0 ? "PAPERBACK" : "HARDCOVER",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000 + i * 1000,
        stock: 0,
      },
    });
  }
  await prisma.user.create({ data: { id: userId, email: `wla-${tag}@example.test`, name: "R" } });
}
