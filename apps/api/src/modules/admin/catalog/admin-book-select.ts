import type { Prisma } from "../../../generated/prisma/client.js";
import { editionDetailsSelect } from "../../products/book-detail/edition-details.js";
import { readOnlineSelect } from "../../products/book-detail/read-online.js";

export const workSelect = {
  id: true,
  title: true,
  openLibraryKey: true,
  firstPublishedYear: true,
} as const;

/** Everything the edit form shows, inactive editions included. */
export const adminBookSelect = {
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
  lowStockThreshold: true,
  isActive: true,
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
  images: {
    where: { position: 0 },
    orderBy: { id: "asc" },
    take: 1,
    select: { url: true, publicId: true, alt: true },
  },
  authors: {
    orderBy: [{ position: "asc" }, { role: "asc" }],
    select: {
      role: true,
      position: true,
      author: { select: { id: true, slug: true, name: true } },
    },
  },
} satisfies Prisma.ProductSelect;

export type AdminBookRow = Prisma.ProductGetPayload<{ select: typeof adminBookSelect }>;
