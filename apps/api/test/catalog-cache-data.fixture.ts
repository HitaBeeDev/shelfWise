import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    authorId,
    a,
    b,
    slug,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    authorId: `${string}-${string}-${string}-${string}-${string}`;
    a: `${string}-${string}-${string}-${string}-${string}`;
    b: `${string}-${string}-${string}-${string}-${string}`;
    slug: (id: string) => string;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `cache-${tag}`, name: "Cache" } });
  await prisma.work.create({ data: { id: workId, title: `Cache work ${tag}` } });
  await prisma.author.create({
    data: { id: authorId, slug: `cache-author-${tag}`, name: `Old Name ${tag}` },
  });
  for (const id of [a, b]) {
    await prisma.product.create({
      data: {
        id,
        slug: slug(id),
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Cache ${tag} ${id === a ? "A" : "B"}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: id === a ? "PAPERBACK" : "HARDCOVER",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 3,
        tags: [`cache-${tag}`],
        authors: { create: { authorId, position: 0 } },
      },
    });
  }
}
