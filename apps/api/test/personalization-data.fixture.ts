import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workIds,
    productIds,
    reader,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workIds: `${string}-${string}-${string}-${string}-${string}`[];
    productIds: `${string}-${string}-${string}-${string}-${string}`[];
    reader: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `pc-${tag}`, name: "PC" } });
  await prisma.work.createMany({ data: workIds.map((id) => ({ id, title: "PC" })) });
  for (const [i, id] of productIds.entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `pc-${tag}-${i}`,
        isbn: testIsbn(),
        workId: workIds[i]!,
        genreId,
        title: `PC ${i}`,
        description: "Consent fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 1,
      },
    });
  }
  // Activity that would feed the shelves: an interest and a remembered view.
  await prisma.user.create({
    data: {
      id: reader,
      email: `pc-${tag}@example.test`,
      name: "P",
      rememberViews: true,
      interests: { create: { genreId } },
      recentlyViewed: { create: { productId: productIds[0]! } },
    },
  });
}
