import { Prisma } from "../src/generated/prisma/client.js";
import { hardFilterSql } from "../src/modules/search/hard-filters.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    parentId,
    key,
    childId,
    otherGenreId,
    authorId,
    otherAuthorId,
    workId,
    otherWorkId,
    books,
    base,
    ids,
  }: {
    parentId: `${string}-${string}-${string}-${string}-${string}`;
    key: string;
    childId: `${string}-${string}-${string}-${string}-${string}`;
    otherGenreId: `${string}-${string}-${string}-${string}-${string}`;
    authorId: `${string}-${string}-${string}-${string}-${string}`;
    otherAuthorId: `${string}-${string}-${string}-${string}-${string}`;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    otherWorkId: `${string}-${string}-${string}-${string}-${string}`;
    books: Record<string, Partial<typeof base>>;
    base: {
      priceCents: number;
      pages: number;
      language: string;
      stock: number;
      isActive: boolean;
      genreId: `${string}-${string}-${string}-${string}-${string}`;
      authorId: `${string}-${string}-${string}-${string}-${string}`;
    };
    ids: { [k: string]: `${string}-${string}-${string}-${string}-${string}` };
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: parentId, slug: key, name: "Test parent" } });
  await prisma.genre.create({
    data: { id: childId, slug: `${key}-child`, name: "Child", parentId },
  });
  await prisma.genre.create({ data: { id: otherGenreId, slug: `${key}-other`, name: "Other" } });
  await prisma.author.createMany({
    data: [
      { id: authorId, slug: key, name: "A" },
      { id: otherAuthorId, slug: `${key}-b`, name: "B" },
    ],
  });
  await prisma.work.createMany({
    data: [
      { id: workId, title: "W" },
      { id: otherWorkId, title: "W2" },
    ],
  });
  for (const [name, diff] of Object.entries(books)) {
    const b = { ...base, ...diff };
    await prisma.product.create({
      data: {
        id: ids[name]!,
        slug: `${key}-${name.toLowerCase()}`,
        isbn: testIsbn(),
        workId: name === "onEveryLimit" ? workId : otherWorkId,
        genreId: b.genreId,
        title: name,
        description: "Private hard-filter fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: b.language,
        pages: b.pages,
        publishedYear: 2016,
        priceCents: b.priceCents,
        stock: b.stock,
        isActive: b.isActive,
        authors: { create: { authorId: b.authorId, position: 0 } },
      },
    });
  }
}

export function hardFilterMatches(
  getPrisma: () => PrismaService,
  hard: Parameters<typeof hardFilterSql>[0],
  ids: Record<string, string>,
) {
  return async function (ctx: Parameters<typeof hardFilterSql>[1] = {}) {
    const rows = await getPrisma().$queryRaw<{ id: string }[]>`
      SELECT p.id::text FROM products p
      WHERE ${hardFilterSql(hard, ctx)} AND p.id IN (${Prisma.join(Object.values(ids).map((id) => Prisma.sql`${id}::uuid`))})`;
    return rows.map((r) => r.id);
  };
}
