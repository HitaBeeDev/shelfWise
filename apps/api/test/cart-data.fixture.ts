import { randomUUID } from "node:crypto";

import type { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function cartData() {
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const products = { plenty: randomUUID(), few: randomUUID(), gone: randomUUID() };
  async function seed(prisma: PrismaService) {
    await prisma.genre.create({ data: { id: genreId, slug: `cart-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({
      data: { id: userId, email: `cart-${tag}@example.test`, name: "Cart Test" },
    });
    const make = (id: string, name: string, stock: number, isActive = true) =>
      prisma.product.create({
        data: {
          id,
          slug: `cart-${tag}-${name}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `Cart ${name} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1299,
          stock,
          isActive,
        },
      });
    await make(products.plenty, "plenty", 10);
    await make(products.few, "few", 2);
    await make(products.gone, "gone", 5, false);
  }

  async function clear(prisma: PrismaService, createdCarts: string[]) {
    await prisma.cart.deleteMany({
      where: {
        OR: [{ userId }, { items: { some: { productId: { in: Object.values(products) } } } }],
      },
    });
    await prisma.product.deleteMany({ where: { id: { in: Object.values(products) } } });
    await prisma.work.deleteMany({ where: { id: workId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.genre.deleteMany({ where: { id: genreId } });
    await prisma.cart.deleteMany({ where: { id: { in: createdCarts } } });
  }

  return { products, tag, userId, seed, clear };
}
