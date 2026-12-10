import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export function catalogBooks() {
  const key = `catalog-test-${randomUUID()}`;
  const authorId = randomUUID();
  const parentId = randomUUID();
  const childId = randomUUID();
  const workId = randomUUID();
  const ids = Array.from({ length: 4 }, () => randomUUID()).sort();

  async function seed(prisma: PrismaService) {
    await prisma.genre.create({ data: { id: parentId, slug: key, name: "Test parent" } });
    await prisma.genre.create({
      data: { id: childId, slug: `${key}-child`, name: "Test child", parentId },
    });
    await prisma.author.create({ data: { id: authorId, slug: key, name: "Test Author" } });
    await prisma.work.create({ data: { id: workId, title: "Test Work" } });
    for (let i = 0; i < ids.length; i++) {
      await prisma.product.create({
        data: {
          id: ids[i],
          slug: `${key}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId: i === 0 ? parentId : childId,
          title: `Test ${i}`,
          description: "Private catalog test fixture",
          // Filters: 0 = Test, ab 8, signed; 1 = its own publisher, adult,
          // illustrated (a special edition).
          publisher: i === 1 ? `Ümlaut ${key}` : "Test",
          readingAgeMin: i === 0 ? 8 : null,
          editionFeatures: i === 0 ? ["signed"] : i === 1 ? ["illustrated"] : [],
          format: i === 0 ? "PAPERBACK" : "HARDCOVER",
          language: i === 0 ? "en" : "de",
          pages: 100 + i * 100,
          publishedYear: 2000 + i,
          priceCents: 1000 + i * 100,
          stock: i === 2 ? 0 : 1,
          isActive: i !== 3,
          tags: i === 0 ? ["winter"] : [],
          ratingAvg: i === 0 ? 4.5 : 3,
          ratingCount: i === 0 ? 10 : 20,
          authorNames: "Test Author",
          authors: { create: { authorId, position: 0 } },
          ...(i === 0 && {
            images: {
              create: {
                url: "https://example.com/cover.jpg",
                alt: "Cover",
                publicId: key,
                position: 0,
              },
            },
          }),
        },
      });
    }
  }

  async function clear(prisma: PrismaService) {
    await prisma.product.deleteMany({ where: { id: { in: ids } } });
    await prisma.work.deleteMany({ where: { id: workId } });
    await prisma.author.deleteMany({ where: { id: authorId } });
    await prisma.genre.deleteMany({ where: { id: childId } });
    await prisma.genre.deleteMany({ where: { id: parentId } });
  }

  return { authorId, parentId, childId, workId, ids, key, seed, clear };
}
