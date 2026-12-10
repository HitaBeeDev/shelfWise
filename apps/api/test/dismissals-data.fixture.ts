import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    works,
    en,
    de,
    other,
    third,
    reader,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    works: `${string}-${string}-${string}-${string}-${string}`[];
    en: `${string}-${string}-${string}-${string}-${string}`;
    de: `${string}-${string}-${string}-${string}-${string}`;
    other: `${string}-${string}-${string}-${string}-${string}`;
    third: `${string}-${string}-${string}-${string}-${string}`;
    reader: `${string}-${string}-${string}-${string}-${string}`;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `ni-${tag}`, name: "NI genre" } });
  await prisma.work.createMany({ data: works.map((id) => ({ id, title: "NI" })) });
  const books: [string, string, string][] = [
    [en, works[0]!, "en"],
    [de, works[0]!, "de"],
    [other, works[1]!, "en"],
    [third, works[2]!, "en"],
  ];
  for (const [i, [id, workId, language]] of books.entries()) {
    await prisma.product.create({
      data: {
        id,
        slug: `ni-${tag}-${i}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `NI ${i}`,
        description: "Not interested fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language,
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 2,
        ratingAvg: 5 - i * 0.1,
        ratingCount: 20,
      },
    });
  }
  await prisma.user.create({
    data: { id: reader, email: `ni-${tag}@example.test`, name: "N", personalizedAt: new Date() },
  });
  // Interests alone fill "Picked for you" with this genre's books.
  await prisma.userInterest.create({ data: { userId: reader, genreId } });
}
