import { slugify } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import type { ProviderBook } from "../book-provider.js";

/**
 * The shop author for an Open Library author: by key, else by name (adopting the key),
 * else a new author with a free slug.
 */
export async function authorIdFor(
  tx: Prisma.TransactionClient,
  author: ProviderBook["authors"][number],
): Promise<string> {
  if (author.key) {
    const byKey = await tx.author.findUnique({
      where: { openLibraryKey: author.key },
      select: { id: true },
    });
    if (byKey) return byKey.id;
  }
  const byName = await tx.author.findFirst({
    where: { name: { equals: author.name, mode: "insensitive" } },
    select: { id: true, openLibraryKey: true },
  });
  if (byName && (!author.key || !byName.openLibraryKey)) {
    if (author.key) {
      await tx.author.update({
        where: { id: byName.id },
        data: { openLibraryKey: author.key },
        select: { id: true },
      });
    }
    return byName.id;
  }
  const base = slugify(author.name) || "author";
  let slug = base;
  for (let n = 2; await tx.author.findUnique({ where: { slug }, select: { id: true } }); n++) {
    slug = n === 2 && author.key ? `${base}-${author.key.toLowerCase()}` : `${base}-${n}`;
  }
  const created = await tx.author.create({
    data: { slug, name: author.name.slice(0, 200), openLibraryKey: author.key },
    select: { id: true },
  });
  return created.id;
}
