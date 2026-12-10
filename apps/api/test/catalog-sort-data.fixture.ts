import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedCatalogSales } from "./catalog-sort-sales.fixture.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    key,
    workId,
    authors,
    editorId,
    ids,
    email,
    day,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    key: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    authors: {
      id: `${string}-${string}-${string}-${string}-${string}`;
      name: string;
      book: `${string}-${string}-${string}-${string}-${string}`;
    }[];
    editorId: `${string}-${string}-${string}-${string}-${string}`;
    ids: {
      A: `${string}-${string}-${string}-${string}-${string}`;
      B: `${string}-${string}-${string}-${string}-${string}`;
      C: `${string}-${string}-${string}-${string}-${string}`;
      D: `${string}-${string}-${string}-${string}-${string}`;
    };
    email: string;
    day: 86400000;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: key, name: "Sort test" } });
  await prisma.work.create({ data: { id: workId, title: "Sort test work" } });
  for (const [i, author] of authors.entries()) {
    await prisma.author.create({
      data: { id: author.id, slug: `${key}-${i}`, name: author.name },
    });
  }
  await prisma.author.create({
    data: { id: editorId, slug: `${key}-editor`, name: "Aaron Editor" },
  });
  const titles = { A: "Zebra", B: "Mond", C: "Ärger", D: "Abc" };
  for (const [letter, id] of Object.entries(ids) as [keyof typeof ids, string][]) {
    const author = authors.find((a) => a.book === id);
    await prisma.product.create({
      data: {
        id,
        slug: `${key}-${letter.toLowerCase()}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: titles[letter],
        description: "Private sort test fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 5,
        ratingCount: letter === "A" ? 5 : 1,
        authorNames: author?.name ?? "Aaron Editor",
        authors: {
          create: author
            ? { authorId: author.id, position: 0 }
            : { authorId: editorId, position: 0, role: "EDITOR" },
        },
      },
    });
  }

  await seedCatalogSales(prisma, ids, email, day);
}
