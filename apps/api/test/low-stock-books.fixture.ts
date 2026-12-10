import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function lowStockBooks(
  getPrisma: () => PrismaService,
  books: string[],
  tag: string,
  workId: string,
  genreId: string,
) {
  /** A book with this stock and threshold, not alerted. */
  const bookWith = async (stock: number, threshold = 5, isActive = true) => {
    const id = randomUUID();
    books.push(id);
    await getPrisma().product.create({
      data: {
        id,
        slug: `low-${tag}-${books.length}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Low ${tag} ${books.length}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock,
        lowStockThreshold: threshold,
        isActive,
      },
    });
    return id;
  };
  const setStock = (id: string, stock: number) =>
    getPrisma().product.update({ where: { id }, data: { stock }, select: { id: true } });
  const alertedAt = async (id: string) =>
    (
      await getPrisma().product.findUniqueOrThrow({
        where: { id },
        select: { lowStockAlertedAt: true },
      })
    ).lowStockAlertedAt;

  return { bookWith, setStock, alertedAt };
}
