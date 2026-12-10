import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function restockBooks(
  getPrisma: () => PrismaService,
  books: string[],
  users: string[],
  tag: string,
  workId: string,
  genreId: string,
) {
  const bookWith = async (stock: number, isActive = true) => {
    const id = randomUUID();
    books.push(id);
    const slug = `bis-${tag}-${books.length}`;
    await getPrisma().product.create({
      data: {
        id,
        slug,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Back ${tag} ${books.length}`,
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
    return { id, slug };
  };
  const subscribers = (productId: string) =>
    getPrisma().backInStockSubscription.count({ where: { productId } });
  const setStock = (id: string, stock: number) =>
    getPrisma().product.update({ where: { id }, data: { stock }, select: { id: true } });
  const subscribeAll = async (productId: string, who = users) => {
    await getPrisma().backInStockSubscription.createMany({
      data: who.map((userId) => ({ userId, productId })),
    });
  };

  return { bookWith, subscribers, setStock, subscribeAll };
}
