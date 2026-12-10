import { type ProductSummary, productSummarySchema } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import type { PrismaService } from "../../prisma/prisma.service.js";

// Select only card fields; descriptions, embeddings and author joins stay in the DB.
export const summarySelect = {
  id: true,
  slug: true,
  workId: true,
  title: true,
  authorNames: true,
  format: true,
  language: true,
  pages: true,
  priceCents: true,
  stock: true,
  coverId: true,
  ratingAvg: true,
  ratingCount: true,
  genre: { select: { id: true, slug: true, name: true } },
  images: { where: { position: 0 }, orderBy: { id: "asc" }, take: 1, select: { url: true } },
} satisfies Prisma.ProductSelect;

type SummaryRow = Prisma.ProductGetPayload<{ select: typeof summarySelect }>;

export function toSummary({ images, ...row }: SummaryRow): ProductSummary {
  return productSummarySchema.parse({ ...row, coverUrl: images[0]?.url ?? null });
}

/** Cards for the given ids, by id; ids that no longer match `where` are left out. */
export async function summaryMap(
  db: Pick<PrismaService, "product">,
  ids: string[],
  where: Prisma.ProductWhereInput = {},
): Promise<Map<string, ProductSummary>> {
  const rows = await db.product.findMany({
    where: { ...where, id: { in: ids } },
    select: summarySelect,
  });
  return new Map(rows.map((row) => [row.id, toSummary(row)]));
}

/** Cards for the given ids, in that order. */
export async function summariesInOrder(
  db: Pick<PrismaService, "product">,
  ids: string[],
  where: Prisma.ProductWhereInput = {},
): Promise<ProductSummary[]> {
  const byId = await summaryMap(db, ids, where);
  return ids.flatMap((id) => {
    const summary = byId.get(id);
    return summary ? [summary] : [];
  });
}
