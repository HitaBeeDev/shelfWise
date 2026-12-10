import { randomUUID } from "node:crypto";

import type { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function checkoutData() {
  const tag = randomUUID().slice(0, 8);
  const email = `checkout-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const books = { a: randomUUID(), b: randomUUID(), c: randomUUID() };

  async function seed(prisma: PrismaService) {
    await prisma.genre.create({ data: { id: genreId, slug: `checkout-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({ data: { id: userId, email, name: "Checkout Test" } });
    const make = (id: string, name: string, priceCents: number, stock: number) =>
      prisma.product.create({
        data: {
          id,
          slug: `checkout-${tag}-${name}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `Checkout ${name} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents,
          stock,
        },
      });
    await make(books.a, "a", 1299, 10);
    await make(books.b, "b", 2400, 10);
    await make(books.c, "c", 899, 1);
  }

  async function clear(prisma: PrismaService, carts: string[]) {
    await prisma.order.deleteMany({ where: { email } });
    await prisma.cart.deleteMany({
      where: {
        OR: [{ userId }, { items: { some: { productId: { in: Object.values(books) } } } }],
      },
    });
    await prisma.cart.deleteMany({ where: { id: { in: carts } } });
    await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
    await prisma.work.deleteMany({ where: { id: workId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.genre.deleteMany({ where: { id: genreId } });
  }

  return { books, email, userId, seed, clear };
}
