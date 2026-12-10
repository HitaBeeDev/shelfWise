import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { COLLECTIONS } from "./collections.ts";

export async function seedCollections(
  prisma: PrismaClient,
  productIds: ReadonlyMap<string, string>,
) {
  let collections = 0;
  for (const c of COLLECTIONS) {
    if (await prisma.collection.findUnique({ where: { slug: c.slug }, select: { id: true } })) {
      continue;
    }
    const day = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`) : null);
    const items = c.books.flatMap((b) => {
      const productId = productIds.get(b.isbn);
      return productId ? [{ productId, note: b.note }] : [];
    });
    await prisma.collection.create({
      data: {
        slug: c.slug,
        kind: c.kind,
        title: c.title,
        description: c.description,
        startsOn: day(c.startsOn),
        endsOn: day(c.endsOn),
        items: { create: items.map((item, position) => ({ ...item, position })) },
      },
    });
    collections++;
  }
  return collections;
}
