import type { AdminCollection, Collection, CollectionKind } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { summarySelect, toSummary } from "../product-summary.js";
import { isLive, toDay } from "./collection-dates.js";

export const KIND_ORDER: Record<CollectionKind, number> = {
  STAFF_PICKS: 0,
  SEASONAL: 1,
  BOOK_CLUB: 2,
};

export const NOT_FOUND = "No collection with that address.";

/** The storefront sees only active books. */
export const publicSelect = {
  slug: true,
  kind: true,
  title: true,
  description: true,
  startsOn: true,
  items: {
    where: { product: { isActive: true } },
    orderBy: { position: "asc" },
    select: { note: true, product: { select: summarySelect } },
  },
} satisfies Prisma.CollectionSelect;
type PublicRow = Prisma.CollectionGetPayload<{ select: typeof publicSelect }>;

export const toPublic = (row: PublicRow): Collection => ({
  slug: row.slug,
  kind: row.kind,
  title: row.title,
  description: row.description,
  books: row.items.map((i) => ({ book: toSummary(i.product), note: i.note })),
});

export const adminSelect = {
  id: true,
  slug: true,
  kind: true,
  title: true,
  description: true,
  startsOn: true,
  endsOn: true,
  updatedAt: true,
  items: {
    orderBy: { position: "asc" },
    select: { note: true, product: { select: { ...summarySelect, isActive: true } } },
  },
} satisfies Prisma.CollectionSelect;
type AdminRow = Prisma.CollectionGetPayload<{ select: typeof adminSelect }>;

export function toAdmin(row: AdminRow, day: string): AdminCollection {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: row.title,
    description: row.description,
    startsOn: toDay(row.startsOn),
    endsOn: toDay(row.endsOn),
    live: isLive(row, day),
    books: row.items.map(({ note, product: { isActive, ...product } }) => ({
      book: { ...toSummary(product), isActive },
      note,
    })),
    updatedAt: row.updatedAt.toISOString(),
  };
}
