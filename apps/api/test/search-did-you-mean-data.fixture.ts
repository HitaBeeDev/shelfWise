import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    key,
    workIds,
    WORD,
    ids,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    key: string;
    workIds: `${string}-${string}-${string}-${string}-${string}`[];
    WORD: "zorquabe";
    ids: `${string}-${string}-${string}-${string}-${string}`[];
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: key, name: `Genre ${key}` } });
  await prisma.work.createMany({
    data: workIds.map((id, i) => ({ id, title: `The ${WORD} ${i + 1}` })),
  });
  for (const [i, id] of ids.entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `${key}-${i}`,
        isbn: testIsbn(),
        workId: workIds[i]!,
        genreId,
        title: `The ${WORD} ${i + 1}`,
        description: "Private spelling fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 900,
        stock: 1,
      },
    });
  }
}
