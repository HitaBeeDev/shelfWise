import type { Prisma } from "../../../generated/prisma/client.js";
import { editionDetailsSelect } from "./edition-details.js";
import { readOnlineSelect } from "./read-online.js";

// Other editions come through the work, so the page needs one query.
export const bookDetailSelect = {
  id: true,
  slug: true,
  isbn: true,
  workId: true,
  title: true,
  subtitle: true,
  description: true,
  format: true,
  pages: true,
  language: true,
  publishedYear: true,
  publisher: true,
  priceCents: true,
  stock: true,
  outOfPrint: true,
  tags: true,
  coverId: true,
  ...readOnlineSelect,
  ...editionDetailsSelect,
  authorNames: true,
  ratingAvg: true,
  ratingCount: true,
  createdAt: true,
  updatedAt: true,
  genre: { select: { id: true, slug: true, name: true } },
  images: { where: { position: 0 }, orderBy: { id: "asc" }, take: 1, select: { url: true } },
  authors: {
    orderBy: [{ position: "asc" }, { role: "asc" }],
    select: {
      role: true,
      position: true,
      author: { select: { id: true, slug: true, name: true } },
    },
  },
  work: {
    select: {
      id: true,
      title: true,
      openLibraryKey: true,
      firstPublishedYear: true,
      awards: true,
      series: {
        select: {
          slug: true,
          name: true,
          works: {
            select: {
              id: true,
              title: true,
              seriesPosition: true,
              seriesReadingPosition: true,
              seriesCovers: true,
              editions: {
                where: { isActive: true },
                orderBy: { id: "asc" },
                select: { slug: true, language: true, stock: true },
              },
            },
          },
        },
      },
      editions: {
        where: { isActive: true },
        orderBy: [{ format: "asc" }, { language: "asc" }, { id: "asc" }],
        select: {
          id: true,
          slug: true,
          isbn: true,
          format: true,
          language: true,
          priceCents: true,
          stock: true,
          outOfPrint: true,
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

export type BookDetailRow = Prisma.ProductGetPayload<{ select: typeof bookDetailSelect }>;
