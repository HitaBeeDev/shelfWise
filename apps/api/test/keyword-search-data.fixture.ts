import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    seriesId,
    seriesName,
    workA,
    workB,
    workC,
    original,
    workD,
    orchard,
    books,
    ids,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    seriesId: `${string}-${string}-${string}-${string}-${string}`;
    seriesName: string;
    workA: `${string}-${string}-${string}-${string}-${string}`;
    workB: `${string}-${string}-${string}-${string}-${string}`;
    workC: `${string}-${string}-${string}-${string}-${string}`;
    original: string;
    workD: `${string}-${string}-${string}-${string}-${string}`;
    orchard: string;
    books: Record<
      string,
      {
        title: string;
        author: string;
        desc: string;
        price: number;
        work: string;
        language?: string | undefined;
        publisher?: string | undefined;
      }
    >;
    ids: Record<string, string>;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `kw-${tag}`, name: "Test" } });
  await prisma.series.create({ data: { id: seriesId, slug: `kw-${tag}`, name: seriesName } });
  await prisma.work.createMany({
    data: [
      { id: workA, title: "A", seriesId, seriesPosition: 2 },
      { id: workB, title: "B" },
      { id: workC, title: original, seriesId, seriesPosition: 1 },
      { id: workD, title: orchard },
    ],
  });
  for (const [name, b] of Object.entries(books)) {
    await prisma.product.create({
      data: {
        id: ids[name],
        slug: `kw-${tag}-${name.toLowerCase()}`,
        isbn: testIsbn(),
        workId: b.work,
        genreId,
        title: b.title,
        authorNames: b.author,
        description: b.desc,
        publisher: b.publisher ?? "Test",
        format: "PAPERBACK",
        language: b.language ?? "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: b.price,
        stock: 1,
      },
    });
  }
}
