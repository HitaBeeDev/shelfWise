import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import type { BooksFixture } from "./books.fixture.js";
import { testIsbn } from "./setup/isbn.js";

export function similarBooksData(fixture: BooksFixture) {
  const { key, childId } = fixture;
  const genreId = randomUUID();
  const [t1, t2] = [`${key}-a`, `${key}-b`];
  const works = Array.from({ length: 7 }, () => randomUUID());
  // name: [work, own genre?, tags, stock, active, rating]
  const fixtures = {
    base: [0, true, [t1, t2], 1, true, 0],
    sameWork: [0, true, [t1, t2], 1, true, 5],
    bestMatch: [1, true, [t1, t2], 1, true, 0],
    otherGenreOneTag: [2, false, [t1], 1, true, 5],
    soldOut: [3, true, [t1, t2], 0, true, 5],
    inactive: [4, true, [t1, t2], 1, false, 5],
    pairHigh: [5, true, [t1], 1, true, 4],
    pairLow: [5, true, [t1], 1, true, 2],
    unrelated: [6, false, [], 1, true, 5],
  } as const;
  const productIds = Object.fromEntries(
    Object.keys(fixtures).map((name) => [name, randomUUID()]),
  ) as Record<keyof typeof fixtures, string>;

  beforeAll(async () => {
    await fixture.prisma.genre.create({ data: { id: genreId, slug: `${key}-sim`, name: "Sim" } });
    await fixture.prisma.work.createMany({ data: works.map((id) => ({ id, title: "Sim work" })) });
    for (const [name, [work, ownGenre, tags, stock, isActive, rating]] of Object.entries(
      fixtures,
    )) {
      await fixture.prisma.product.create({
        data: {
          id: productIds[name as keyof typeof fixtures],
          slug: `${key}-sim-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId: works[work]!,
          genreId: ownGenre ? genreId : childId,
          title: name,
          description: "Private similar-books fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock,
          isActive,
          tags: [...tags],
          ratingAvg: rating,
        },
      });
    }
  });

  async function clear(prisma: PrismaService) {
    await prisma.product.deleteMany({ where: { id: { in: Object.values(productIds) } } });
    await prisma.work.deleteMany({ where: { id: { in: works } } });
    await prisma.genre.deleteMany({ where: { id: genreId } });
  }

  return { productIds, clear };
}
