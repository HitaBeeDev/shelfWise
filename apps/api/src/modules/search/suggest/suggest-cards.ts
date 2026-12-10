import type { SearchSuggestResponse } from "@shelfwise/shared";

import type { PrismaService } from "../../../prisma/prisma.service.js";

type Book = SearchSuggestResponse["books"][number];

/** The small cards the search box shows, in the given order. */
export async function suggestCards(
  db: Pick<PrismaService, "product">,
  ids: string[],
): Promise<Book[]> {
  if (ids.length === 0) return [];
  const rows = await db.product.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      slug: true,
      title: true,
      authorNames: true,
      coverId: true,
      priceCents: true,
      genre: { select: { id: true, slug: true, name: true } },
      images: { where: { position: 0 }, orderBy: { id: "asc" }, take: 1, select: { url: true } },
    },
  });
  const byId = new Map(
    rows.map(({ images, ...row }) => [row.id, { ...row, coverUrl: images[0]?.url ?? null }]),
  );
  return ids.flatMap((id) => byId.get(id) ?? []);
}
