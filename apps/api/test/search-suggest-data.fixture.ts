import { PrismaService } from "../src/prisma/prisma.service.js";

export async function seedTestData(
  prisma: PrismaService,
  input: {
    genreId: string;
    tag: string;
    word: (value: string) => string;
    emptyGenreId: string;
    seriesId: string;
    works: Record<"garden" | "other" | "mid", string>;
    authors: Record<"author" | "translator", string>;
    ids: Record<"paperback" | "hardcover" | "laterWord" | "midWord" | "withdrawn", string>;
    isbns: Record<string, string>;
  },
): Promise<void> {
  const { genreId, tag, word, emptyGenreId, seriesId, works, authors, ids, isbns } = input;
  await prisma.genre.createMany({
    data: [
      { id: genreId, slug: `sg-${tag}`, name: `Lyric ${word("verse")}` },
      { id: emptyGenreId, slug: `sg-${tag}-empty`, name: `Empty ${word("verse")}` },
    ],
  });
  await prisma.series.create({
    data: { id: seriesId, slug: `sg-${tag}`, name: `The ${word("ember")} Cycle` },
  });
  await prisma.work.createMany({
    // The Road's original title differs from the edition's (a translation, say)
    // The Road is book 1 of a series, the Garden book 2
    data: Object.values(works).map((id) => ({
      id,
      title: id === works.other ? `${word("lantern")} Keeper` : "W",
      ...(id === works.other ? { seriesId, seriesPosition: 1 } : {}),
      ...(id === works.garden ? { seriesId, seriesPosition: 2 } : {}),
    })),
  });
  await prisma.author.createMany({
    data: [
      { id: authors.author, slug: `sg-${tag}-a`, name: `Hilde ${word("kranich")}` },
      { id: authors.translator, slug: `sg-${tag}-t`, name: `Tom ${word("wendel")}` },
    ],
  });
  const books: [string, string, string, number, boolean][] = [
    // id, work, title, ratings, active
    [ids.paperback, works.garden, `${word("frost")} Garden`, 5, true],
    [ids.hardcover, works.garden, `${word("frost")} Garden`, 50, true],
    [ids.laterWord, works.other, `The ${word("frost")} Road`, 1, true],
    [ids.midWord, works.mid, `Un${word("frost")} Days`, 900, true],
    [ids.withdrawn, works.mid, `${word("frost")} Withdrawn`, 900, false],
  ];
  for (const [id, workId, title, ratingCount, isActive] of books) {
    await prisma.product.create({
      data: {
        id,
        slug: `sg-${tag}-${id.slice(0, 8)}`,
        isbn: isbns[id]!,
        workId,
        genreId,
        title,
        authorNames: `Hilde ${word("kranich")}`,
        description: "Quiet.",
        publisher: "Test",
        format: id === ids.hardcover ? "HARDCOVER" : "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1200,
        stock: 3,
        ratingCount,
        isActive,
      },
    });
  }
  await prisma.productAuthor.createMany({
    data: [
      ...Object.values(ids).map((productId) => ({
        productId,
        authorId: authors.author,
        role: "AUTHOR" as const,
        position: 0,
      })),
      { productId: ids.paperback, authorId: authors.translator, role: "TRANSLATOR", position: 1 },
    ],
  });
}
