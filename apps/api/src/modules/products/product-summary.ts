import { type ProductSummary, productSummarySchema } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

/* Book cards: shared by the catalog, similar books and author pages. */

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
