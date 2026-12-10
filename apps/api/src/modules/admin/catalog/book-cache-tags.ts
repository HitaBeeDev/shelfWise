import { cacheTags } from "@shelfwise/shared";

import type { PrismaService } from "../../../prisma/prisma.service.js";

/** Every cache tag a book appears under; the parent genre's list includes its children's books. */
export async function bookCacheTags(
  db: Pick<PrismaService, "product">,
  id: string,
): Promise<string[]> {
  const book = await db.product.findUnique({
    where: { id },
    select: {
      slug: true,
      workId: true,
      genre: { select: { slug: true, parent: { select: { slug: true } } } },
      authors: { select: { author: { select: { slug: true } } } },
    },
  });
  if (!book) return [];
  return [
    cacheTags.books,
    cacheTags.genres,
    cacheTags.book(book.slug),
    cacheTags.work(book.workId),
    cacheTags.genre(book.genre.slug),
    ...(book.genre.parent ? [cacheTags.genre(book.genre.parent.slug)] : []),
    ...book.authors.map((c) => cacheTags.author(c.author.slug)),
  ];
}
