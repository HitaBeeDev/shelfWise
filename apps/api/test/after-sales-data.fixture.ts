import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function afterSalesData() {
  const tag = randomUUID().slice(0, 8);
  const email = `after-sales-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const books = { a: randomUUID(), b: randomUUID() };

  async function seed(prisma: PrismaService) {
    await prisma.genre.create({ data: { id: genreId, slug: `after-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({ data: { id: userId, email, name: "After Sales" } });
    for (const [key, price] of [
      ["a", 1400],
      ["b", 900],
    ] as const) {
      await prisma.product.create({
        data: {
          id: books[key],
          slug: `after-${tag}-${key}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `After ${key.toUpperCase()} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: price,
          stock: 20,
        },
      });
    }
  }

  async function clear(prisma: PrismaService) {
    await prisma.supportRequest.deleteMany({ where: { email } });
    await prisma.order.deleteMany({ where: { email } });
    await prisma.cart.deleteMany({ where: { userId } });
    await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
    await prisma.work.deleteMany({ where: { id: workId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.genre.deleteMany({ where: { id: genreId } });
  }

  return { tag, email, userId, books, seed, clear };
}
