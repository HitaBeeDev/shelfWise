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
      c: `${string}-${string}-${string}-${string}-${string}`;
    };
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `authorized-${tag}`, name: "Test" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  for (const [name, id] of Object.entries(books)) {
    await prisma.product.create({
      data: {
        id,
        slug: `authorized-${tag}-${name}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Authorized ${name} ${tag}`,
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

export async function clearTestData(
  prisma: PrismaService,
  eventIds: string[],
  email: string,
  carts: string[],
  books: Record<string, string>,
  workId: string,
  genreId: string,
): Promise<void> {
  await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
  await prisma.order.deleteMany({ where: { email } });
  await prisma.cart.deleteMany({ where: { id: { in: carts } } });
  await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
  await prisma.work.deleteMany({ where: { id: workId } });
  await prisma.genre.deleteMany({ where: { id: genreId } });
}
