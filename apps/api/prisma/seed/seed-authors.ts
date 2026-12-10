import type { BookSeed } from "@shelfwise/shared";

import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { Prisma } from "../../src/generated/prisma/client.ts";
import { slugify, uniqueSlugs } from "./slugs.ts";

/** One key per person: the Open Library key, or the name when there is none. */
export const authorKey = (author: BookSeed["authors"][number]) =>
  author.openLibraryKey ?? `name:${author.name}`;
export async function seedAuthors(prisma: PrismaClient, books: readonly BookSeed[]) {
  const people = new Map<string, BookSeed["authors"][number]>();
  for (const book of books)
    for (const author of book.authors) people.set(authorKey(author), author);
  const sortedPeople = [...people.values()].sort((a, b) =>
    authorKey(a).localeCompare(authorKey(b)),
  );
  const authorSlugs = uniqueSlugs(
    sortedPeople,
    (author) => slugify(author.name),
    (author, attempt) =>
      attempt === 1 && author.openLibraryKey
        ? author.openLibraryKey.toLowerCase()
        : String(attempt),
  );
  const authorIds = new Map<string, string>();
  for (const author of sortedPeople) {
    // The portrait follows the source on every run: one whose licence no longer checks out
    // is removed.
    const photo = author.photo ?? Prisma.DbNull;
    const data = { name: author.name, openLibraryKey: author.openLibraryKey, photo };
    // Slugs are only set on create: a rerun never moves an existing URL.
    const row = author.openLibraryKey
      ? await prisma.author.upsert({
          where: { openLibraryKey: author.openLibraryKey },
          create: { ...data, slug: authorSlugs.get(author)! },
          update: { name: author.name, photo },
        })
      : await prisma.author.upsert({
          where: { slug: authorSlugs.get(author)! },
          create: { ...data, slug: authorSlugs.get(author)! },
          update: { name: author.name, photo },
        });
    authorIds.set(authorKey(author), row.id);
  }
  return { authorIds, sortedPeople };
}

export async function removeStaleAuthors(
  prisma: PrismaClient,
  sortedPeople: readonly BookSeed["authors"][number][],
) {
  // Imported authors the catalog no longer credits (a corrected credit, say) lose their
  // page: an author page with no books is a dead end. Only Open Library authors with no
  // books left; anyone an admin added by hand (no Open Library key) stays.
  return prisma.author.deleteMany({
    where: {
      openLibraryKey: { not: null, notIn: sortedPeople.flatMap((a) => a.openLibraryKey ?? []) },
      products: { none: {} },
    },
  });
}
