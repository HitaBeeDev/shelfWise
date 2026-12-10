import type { BookSeed } from "@shelfwise/shared";

import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { authorNamesFrom } from "../../src/modules/products/author-names.ts";
import { editionDetailsData } from "../../src/modules/products/book-detail/edition-details.ts";
import { authorKey } from "./seed-authors.ts";
import { slugify, uniqueSlugs } from "./slugs.ts";

interface EditionLookups {
  authorIds: ReadonlyMap<string, string>;
  workIds: ReadonlyMap<string, string>;
  genreIds: ReadonlyMap<string, string>;
}
export async function seedEditions(
  prisma: PrismaClient,
  books: readonly BookSeed[],
  lookups: EditionLookups,
) {
  const { authorIds, workIds, genreIds } = lookups;
  const productSlugs = uniqueSlugs(
    books,
    (book) => slugify(`${book.title} ${book.format} ${book.language}`),
    (book, attempt) => (attempt === 1 ? book.isbn.slice(-4) : book.isbn),
  );
  for (const book of books) {
    const credits = book.authors.map((author, position) => ({
      authorId: authorIds.get(authorKey(author))!,
      role: author.role,
      position,
    }));
    const data = {
      workId: workIds.get(book.work.openLibraryKey ?? `title:${book.work.title}`)!,
      title: book.title,
      subtitle: book.subtitle,
      description: book.description,
      format: book.format,
      pages: book.pages,
      language: book.language,
      publishedYear: book.publishedYear,
      publisher: book.publisher,
      priceCents: book.priceCents,
      stock: book.stock,
      isActive: true,
      tags: book.tags,
      genreId: genreIds.get(book.genre)!,
      coverId: book.coverId,
      // Where to read it free; refreshed on every seed, like the price.
      readOnlineAccess: book.readOnline?.access ?? null,
      readOnlineUrl: book.readOnline?.url ?? null,
      // Edition details, from the record like the price.
      ...editionDetailsData(book),
      tableOfContents: book.tableOfContents,
      // Same transaction as the ProductAuthor rows: never out of step.
      authorNames: authorNamesFrom(
        book.authors.map((author, position) => ({ name: author.name, position })),
      ),
    };
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.upsert({
        where: { isbn: book.isbn },
        // An import, not a new arrival: followers aren't emailed about the seed's books
        // (NewBookNoticesService). Only set on create.
        create: {
          ...data,
          isbn: book.isbn,
          slug: productSlugs.get(book)!,
          announcedAt: new Date(),
        },
        update: data,
      });
      await tx.productAuthor.deleteMany({ where: { productId: product.id } });
      await tx.productAuthor.createMany({
        data: credits.map((credit) => ({ ...credit, productId: product.id })),
        skipDuplicates: true,
      });
    });
  }
}
