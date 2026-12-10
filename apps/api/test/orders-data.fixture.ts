import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    alice,
    bob,
    admin,
    book,
    gone,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    alice: `${string}-${string}-${string}-${string}-${string}`;
    bob: `${string}-${string}-${string}-${string}-${string}`;
    admin: `${string}-${string}-${string}-${string}-${string}`;
    book: `${string}-${string}-${string}-${string}-${string}`;
    gone: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `orders-${tag}`, name: "Test" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  for (const [i, id] of [alice, bob, admin].entries()) {
    await prisma.user.create({
      data: { id, email: `orders-${tag}-${i}@example.test`, name: "U" },
    });
  }
  for (const id of [book, gone]) {
    await prisma.product.create({
      data: {
        id,
        slug: `orders-${tag}-${id.slice(0, 4)}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Orders ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 5,
        coverId: 42,
      },
    });
  }
}
