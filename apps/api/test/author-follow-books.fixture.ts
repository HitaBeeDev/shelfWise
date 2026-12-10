import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function authorFollowBooks(
  getPrisma: () => PrismaService,
  books: string[],
  tag: string,
  workId: string,
  genreId: string,
) {
  /** A new edition (not yet announced), credited to `credits` in order. */
  const newBook = async (
    stock: number,
    credits: { authorId: string; role: "AUTHOR" | "TRANSLATOR" }[],
    isActive = true,
  ) => {
    const id = randomUUID();
    books.push(id);
    await getPrisma().product.create({
      data: {
        id,
        slug: `follow-${tag}-${books.length}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `New ${tag} ${books.length}`,
        authorNames: "Test",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 200,
        publishedYear: 2026,
        priceCents: 1800,
        stock,
        isActive,
        authors: { create: credits.map((c, position) => ({ ...c, position })) },
      },
    });
    return id;
  };
  const followAll = (authorId: string, who: string[]) =>
    getPrisma().authorFollow.createMany({ data: who.map((userId) => ({ userId, authorId })) });
  const announcedAt = async (id: string) =>
    (await getPrisma().product.findUniqueOrThrow({ where: { id }, select: { announcedAt: true } }))
      .announcedAt;

  return { newBook, followAll, announcedAt };
}
