import type { ShelfEntry } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { summarySelect, toSummary } from "../../products/product-summary.js";
import { day } from "./shelf-dates.js";

export const entrySelect = {
  id: true,
  productId: true,
  workId: true,
  title: true,
  author: true,
  isbn: true,
  pages: true,
  status: true,
  owned: true,
  startedOn: true,
  finishedOn: true,
  currentPage: true,
  rating: true,
  notes: true,
  tags: true,
  addedAt: true,
  updatedAt: true,
  product: { select: { ...summarySelect, isbn: true, isActive: true } },
} satisfies Prisma.ShelfEntrySelect;

export type EntryRow = Prisma.ShelfEntryGetPayload<{ select: typeof entrySelect }>;

/** A shop book shows the shop's title, author, ISBN and pages; a book from elsewhere its own. */
export function toEntry(row: EntryRow, bought: ReadonlySet<string>): ShelfEntry {
  const p = row.product;
  return {
    id: row.id,
    status: row.status,
    book: p ? toSummary(p) : null,
    inShop: p?.isActive ?? false,
    title: p?.title ?? row.title ?? "",
    author: p?.authorNames ?? row.author ?? "",
    isbn: p?.isbn ?? row.isbn,
    pages: p?.pages ?? row.pages,
    owned: row.owned,
    bought: row.workId !== null && bought.has(row.workId),
    startedOn: day(row.startedOn),
    finishedOn: day(row.finishedOn),
    currentPage: row.currentPage,
    rating: row.rating,
    notes: row.notes,
    tags: row.tags,
    addedAt: row.addedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
