import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedReaders } from "./personal-shelves-reader-data.fixture.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    parentGenreId,
    tag,
    genreId,
    seriesId,
    authorA,
    authorC,
    work,
    addBook,
    vec,
    reader,
    newcomer,
    orderId,
    book,
  }: {
    parentGenreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    seriesId: `${string}-${string}-${string}-${string}-${string}`;
    authorA: `${string}-${string}-${string}-${string}-${string}`;
    authorC: `${string}-${string}-${string}-${string}-${string}`;
    work: {
      s1: `${string}-${string}-${string}-${string}-${string}`;
      s2: `${string}-${string}-${string}-${string}-${string}`;
      s3: `${string}-${string}-${string}-${string}-${string}`;
      byA: `${string}-${string}-${string}-${string}-${string}`;
      viewed: `${string}-${string}-${string}-${string}-${string}`;
      nearViewed: `${string}-${string}-${string}-${string}-${string}`;
      nearBought: `${string}-${string}-${string}-${string}-${string}`;
      unrelated: `${string}-${string}-${string}-${string}-${string}`;
    };
    addBook: (
      key: string,
      workId: string,
      vector: number[],
      over?: {
        language?: string | undefined;
        stock?: number | undefined;
        authorId?: string | undefined;
      },
    ) => Promise<void>;
    vec: (axis: number, tilt?: number) => number[];
    reader: `${string}-${string}-${string}-${string}-${string}`;
    newcomer: `${string}-${string}-${string}-${string}-${string}`;
    orderId: `${string}-${string}-${string}-${string}-${string}`;
    book: Record<string, string>;
  },
): Promise<void> {
  await prisma.genre.create({
    data: { id: parentGenreId, slug: `ps-${tag}`, name: "PS parent" },
  });
  await prisma.genre.create({
    data: { id: genreId, slug: `ps-${tag}-sub`, name: "PS genre", parentId: parentGenreId },
  });
  await prisma.series.create({ data: { id: seriesId, slug: `ps-${tag}`, name: `Saga ${tag}` } });
  await prisma.author.createMany({
    data: [
      { id: authorA, slug: `ps-${tag}-a`, name: "Author A" },
      { id: authorC, slug: `ps-${tag}-c`, name: "Author C" },
    ],
  });
  await prisma.work.createMany({
    data: [
      { id: work.s1, title: "Saga 1", seriesId, seriesPosition: 1 },
      { id: work.s2, title: "Saga 2", seriesId, seriesPosition: 2 },
      { id: work.s3, title: "Saga 3", seriesId, seriesPosition: 3 },
      ...[work.byA, work.viewed, work.nearViewed, work.nearBought, work.unrelated].map((id) => ({
        id,
        title: "Other",
      })),
    ],
  });

  await addBook("s1", work.s1, vec(300), { authorId: authorA });
  // Book 2: the English edition is sold out, the German one in stock.
  await addBook("s2en", work.s2, vec(320), { authorId: authorA, stock: 0 });
  await addBook("s2de", work.s2, vec(320), { authorId: authorA, language: "de" });
  await addBook("s3", work.s3, vec(322), { authorId: authorA });
  await addBook("byA", work.byA, vec(324), { authorId: authorA });
  await addBook("viewed", work.viewed, vec(310), { authorId: authorC });
  await addBook("nearViewed", work.nearViewed, vec(310, 0.4));
  await addBook("nearBought", work.nearBought, vec(300, 0.3));
  await addBook("unrelated", work.unrelated, vec(330));

  await seedReaders(prisma, tag, reader, newcomer, orderId, book.s1!);
}
