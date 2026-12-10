import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { GENRES } from "./genres.ts";

export async function seedGenres(prisma: PrismaClient) {
  const genreIds = new Map<string, string>();
  for (const genre of [...GENRES].sort(
    (a, b) => Number(a.parent !== null) - Number(b.parent !== null),
  )) {
    const parentId = genre.parent ? genreIds.get(genre.parent)! : null;
    const row = await prisma.genre.upsert({
      where: { slug: genre.slug },
      create: { slug: genre.slug, name: genre.name, parentId },
      update: { name: genre.name, parentId },
    });
    genreIds.set(genre.slug, row.id);
  }
  return genreIds;
}
