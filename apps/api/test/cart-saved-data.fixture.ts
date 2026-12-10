import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workIds,
    userId,
    email,
    a,
    b,
    c,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    workIds: `${string}-${string}-${string}-${string}-${string}`[];
    userId: `${string}-${string}-${string}-${string}-${string}`;
    email: string;
    a: `${string}-${string}-${string}-${string}-${string}`;
    b: `${string}-${string}-${string}-${string}-${string}`;
    c: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `saved-${tag}`, name: "Saved" } });
  await prisma.work.createMany({ data: workIds.map((id) => ({ id, title: "W" })) });
  await prisma.user.create({ data: { id: userId, email, name: "Sam Saver" } });
  for (const [i, id] of [a, b, c].entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `saved-${tag}-${i}`,
        isbn: testIsbn(),
        workId: workIds[i]!,
        genreId,
        title: `Saved ${i}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2020,
        priceCents: 1000,
        stock: 5,
      },
    });
  }
}
