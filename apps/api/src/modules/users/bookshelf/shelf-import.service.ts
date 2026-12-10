import { Injectable } from "@nestjs/common";
import { SHELF_MAX, type ShelfImportInput, type ShelfImportResult } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { mergeImport } from "./bookshelf-rules.js";
import { day, toDate } from "./shelf-dates.js";
import { type KnownEntry, knownSelect, ShelfIndex } from "./shelf-import-index.js";

type Row = ShelfImportInput["rows"][number];
type Edition = { id: string; workId: string; pages: number };

/** CSV import (ours or a Goodreads export). */
@Injectable()
export class ShelfImport {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * All or nothing. Existing entries keep what the reader set; rows past the limit are
   * skipped.
   */
  async import(userId: string, { rows }: ShelfImportInput): Promise<ShelfImportResult> {
    const isbns = [...new Set(rows.flatMap((r) => (r.isbn ? [r.isbn] : [])))];
    const products = await this.prisma.product.findMany({
      where: { isbn: { in: isbns }, isActive: true },
      select: { id: true, isbn: true, workId: true, pages: true },
    });
    const byIsbn = new Map(products.map((p) => [p.isbn, p]));
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.shelfEntry.findMany({ where: { userId }, select: knownSelect });
      const index = new ShelfIndex(existing);
      let room = SHELF_MAX - existing.length;
      const result = { added: 0, merged: 0, matched: 0, skipped: 0 };
      for (const row of rows) {
        const product = row.isbn ? byIsbn.get(row.isbn) : undefined;
        if (product) result.matched++;
        const known = index.find(row, product?.workId);
        if (known) {
          await mergeInto(tx, known, row);
          result.merged++;
        } else if (room <= 0) {
          result.skipped++;
        } else {
          index.remember(await create(tx, userId, row, product));
          room--;
          result.added++;
        }
      }
      return result;
    });
  }
}

const incomingOf = (row: Row) => ({
  status: row.status,
  owned: row.owned,
  startedOn: row.startedOn,
  finishedOn: row.finishedOn,
  rating: row.rating,
  notes: row.notes || null,
  tags: row.tags,
});

/** Fills only what the reader hadn't set; the in-memory entry follows for later rows. */
async function mergeInto(tx: Prisma.TransactionClient, known: KnownEntry, row: Row) {
  const change = mergeImport(
    { ...known, startedOn: day(known.startedOn), finishedOn: day(known.finishedOn) },
    incomingOf(row),
  );
  if (Object.keys(change).length === 0) return;
  const dates = { startedOn: toDate(change.startedOn), finishedOn: toDate(change.finishedOn) };
  await tx.shelfEntry.update({
    where: { id: known.id },
    data: { ...change, ...dates },
    select: { id: true },
  });
  Object.assign(known, {
    ...change,
    ...(change.startedOn !== undefined && { startedOn: dates.startedOn }),
    ...(change.finishedOn !== undefined && { finishedOn: dates.finishedOn }),
  });
}

function create(tx: Prisma.TransactionClient, userId: string, row: Row, product?: Edition) {
  const pages = product ? product.pages : row.pages;
  return tx.shelfEntry.create({
    data: {
      userId,
      ...(product
        ? { productId: product.id, workId: product.workId }
        : { title: row.title, author: row.author, isbn: row.isbn, pages: row.pages }),
      ...incomingOf(row),
      startedOn: toDate(row.startedOn),
      finishedOn: toDate(row.finishedOn),
      currentPage: row.status === "READ" && pages !== null ? pages : null,
    },
    select: knownSelect,
  });
}
