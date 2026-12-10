import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    slug,
    seriesId,
    tag,
    userId,
    email,
    works,
    workIds,
    bookIds,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    slug: string;
    seriesId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    userId: `${string}-${string}-${string}-${string}-${string}`;
    email: string;
    works: {
      readonly one: readonly [1, 3, readonly [], true];
      readonly two: readonly [2, 4, readonly [], false];
      readonly three: readonly [3, 5, readonly [], true];
      readonly five: readonly [5, 1, readonly [], true];
      readonly box: readonly [null, null, readonly [1, 2, 3], true];
      readonly guide: readonly [null, null, readonly [], true];
    };
    workIds: Record<"one" | "two" | "three" | "five" | "box" | "guide", string>;
    bookIds: Record<"one" | "two" | "three" | "five" | "box" | "guide", string>;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug, name: "T" } });
  await prisma.series.create({ data: { id: seriesId, slug, name: `Series ${tag}` } });
  await prisma.user.create({ data: { id: userId, email, name: "Reader" } });
  for (const [key, [position, reading, covers, isActive]] of Object.entries(works)) {
    const k = key as keyof typeof works;
    await prisma.work.create({
      data: {
        id: workIds[k],
        title: `Work ${key}`,
        seriesId,
        seriesPosition: position,
        seriesReadingPosition: reading,
        seriesCovers: [...covers],
      },
    });
    await prisma.product.create({
      data: {
        id: bookIds[k],
        slug: `${slug}-${key}`,
        isbn: testIsbn(),
        workId: workIds[k],
        genreId,
        title: `Book ${key}`,
        authorNames: "A",
        description: "Series test fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 2,
        isActive,
      },
    });
  }
}
