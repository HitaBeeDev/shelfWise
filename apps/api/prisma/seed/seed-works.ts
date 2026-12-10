import type { BookSeed } from "@shelfwise/shared";

import type { PrismaClient } from "../../src/generated/prisma/client.ts";

export async function seedWorks(prisma: PrismaClient, books: readonly BookSeed[]) {
  const workIds = new Map<string, string>();
  for (const book of books) {
    const key = book.work.openLibraryKey ?? `title:${book.work.title}`;
    if (workIds.has(key)) continue;
    const data = {
      title: book.work.title,
      firstPublishedYear: book.work.firstPublishedYear,
      awards: book.work.awards,
    };
    const row = book.work.openLibraryKey
      ? await prisma.work.upsert({
          where: { openLibraryKey: book.work.openLibraryKey },
          create: { ...data, openLibraryKey: book.work.openLibraryKey },
          update: data,
        })
      : ((await prisma.work.findFirst({
          where: { title: book.work.title, openLibraryKey: null },
        })) ?? (await prisma.work.create({ data })));
    workIds.set(key, row.id);
  }
  return workIds;
}
