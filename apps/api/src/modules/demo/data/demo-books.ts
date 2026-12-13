import { Prisma } from "../../../generated/prisma/client.js";
import { DEMO_TITLES } from "./demo-titles.js";

const SPARE_BOOKS = 80;

const bookSelect = {
  id: true,
  workId: true,
  title: true,
  authorNames: true,
  format: true,
  isbn: true,
  priceCents: true,
  pages: true,
  authors: { where: { role: "AUTHOR" }, select: { authorId: true } },
} satisfies Prisma.ProductSelect;

export type DemoBook = Prisma.ProductGetPayload<{ select: typeof bookSelect }>;
export type DemoBooks = Record<keyof typeof DEMO_TITLES, DemoBook[]>;

const normalise = (title: string) => title.toLowerCase();

/** Real, buyable editions; each work is used once, so no book is on two shelves at once. */
export async function pickDemoBooks(tx: Prisma.TransactionClient): Promise<DemoBooks> {
  const buyable = {
    isActive: true,
    outOfPrint: false,
    language: "en",
    stock: { gte: 1 },
    coverId: { not: null },
  } satisfies Prisma.ProductWhereInput;
  const order = [
    { ratingCount: "desc" },
    { id: "asc" },
  ] satisfies Prisma.ProductOrderByWithRelationInput[];
  const [named, spare] = await Promise.all([
    tx.product.findMany({
      where: { ...buyable, title: { in: Object.values(DEMO_TITLES).flat(), mode: "insensitive" } },
      orderBy: order,
      select: bookSelect,
    }),
    tx.product.findMany({
      where: { ...buyable, genre: { parent: { slug: "fiction" } } },
      orderBy: order,
      take: SPARE_BOOKS,
      select: bookSelect,
    }),
  ]);

  const byTitle = new Map(named.toReversed().map((book) => [normalise(book.title), book]));
  const usedWorks = new Set(named.map((book) => book.workId));
  const spares = spare.filter((book) => {
    if (usedWorks.has(book.workId)) return false;
    usedWorks.add(book.workId);
    return true;
  });
  return Object.fromEntries(
    Object.entries(DEMO_TITLES).map(([shelf, titles]) => [
      shelf,
      titles.flatMap((title) => byTitle.get(normalise(title)) ?? spares.shift() ?? []),
    ]),
  ) as DemoBooks;
}
