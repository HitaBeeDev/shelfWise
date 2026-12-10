import { priceFor, slugify, stockFor } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { authorNamesFrom } from "../../products/author-names.js";
import type { ProviderBook } from "../book-provider.js";
import { authorIdFor } from "./live-author-rows.js";

type Tx = Prisma.TransactionClient;

/** Writes one Open Library edition as a shop book, with its work and authors. */
export async function createLiveBook(tx: Tx, book: ProviderBook, genreId: string): Promise<string> {
  const work = await tx.work.upsert({
    where: { openLibraryKey: book.workKey },
    create: {
      title: book.workTitle,
      openLibraryKey: book.workKey,
      firstPublishedYear: book.firstPublishedYear,
    },
    update: {},
    select: { id: true },
  });
  const credits: { authorId: string; name: string }[] = [];
  for (const author of book.authors) {
    const id = await authorIdFor(tx, author);
    if (!credits.some((c) => c.authorId === id)) credits.push({ authorId: id, name: author.name });
  }
  const product = await tx.product.create({
    data: {
      slug: await freeSlug(tx, book),
      isbn: book.isbn,
      workId: work.id,
      genreId,
      title: book.title.slice(0, 300),
      subtitle: book.subtitle?.slice(0, 300) ?? null,
      description: book.description ?? "",
      format: book.format,
      pages: book.pages,
      language: book.language,
      publishedYear: book.publishedYear,
      publisher: book.publisher,
      tags: book.tags,
      coverId: book.coverId,
      priceCents: priceFor(book.isbn, book.format),
      stock: stockFor(book.isbn),
      // Browsing a book mustn't email its authors' followers.
      announcedAt: new Date(),
      authorNames: authorNamesFrom(credits.map((c, position) => ({ name: c.name, position }))),
      authors: {
        create: credits.map((c, position) => ({
          authorId: c.authorId,
          role: "AUTHOR" as const,
          position,
        })),
      },
    },
    select: { id: true },
  });
  return product.id;
}

async function freeSlug(tx: Tx, book: ProviderBook): Promise<string> {
  const base =
    slugify(`${book.title} ${book.format} ${book.language}`) ||
    `book-${book.format.toLowerCase()}-${book.language}`;
  const taken = async (slug: string) =>
    Boolean(await tx.product.findUnique({ where: { slug }, select: { id: true } }));
  if (!(await taken(base))) return base;
  const second = `${base}-${book.isbn.slice(-4)}`;
  if (!(await taken(second))) return second;
  for (let n = 2; ; n++) if (!(await taken(`${second}-${n}`))) return `${second}-${n}`;
}
