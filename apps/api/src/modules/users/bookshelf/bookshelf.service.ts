import { Injectable, NotFoundException } from "@nestjs/common";
import type { Bookshelf, ReadingGoalInput, ShelfBook, ShelfEntry } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { entrySelect, toEntry } from "./shelf-entry-view.js";
import { NO_BOOK } from "./shelf-errors.js";
import { ShelfPurchases } from "./shelf-purchases.service.js";

/** The reader's shelf as a whole: reading it, the book page's box and the yearly goal. */
@Injectable()
export class BookshelfService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly purchases: ShelfPurchases,
  ) {}

  async shelf(userId: string): Promise<Bookshelf> {
    const [rows, goals, bought] = await Promise.all([
      this.prisma.shelfEntry.findMany({
        where: { userId },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: entrySelect,
      }),
      this.prisma.readingGoal.findMany({
        where: { userId },
        orderBy: { year: "desc" },
        select: { year: true, target: true },
      }),
      this.purchases.boughtWorks(userId),
    ]);
    const tags = [...new Set(rows.flatMap((r) => r.tags))].sort((a, b) => a.localeCompare(b));
    return { entries: rows.map((r) => toEntry(r, bought)), tags, goals };
  }

  async book(userId: string, productId: string): Promise<ShelfBook> {
    const product = isUuid(productId)
      ? await this.prisma.product.findUnique({ where: { id: productId }, select: { workId: true } })
      : null;
    if (!product) throw new NotFoundException(NO_BOOK);
    const [row, purchases] = await Promise.all([
      this.prisma.shelfEntry.findUnique({
        where: { userId_workId: { userId, workId: product.workId } },
        select: entrySelect,
      }),
      this.purchases.purchasesOf(userId, product.workId),
    ]);
    const bought = new Set(purchases.length > 0 ? [product.workId] : []);
    return { entry: row && toEntry(row, bought), purchases };
  }

  async entry(userId: string, id: string): Promise<ShelfEntry> {
    const row = await this.prisma.shelfEntry.findFirstOrThrow({
      where: { id, userId },
      select: entrySelect,
    });
    const bought = row.workId
      ? await this.purchases.boughtWorks(userId, row.workId)
      : new Set<string>();
    return toEntry(row, bought);
  }

  async remove(userId: string, id: string): Promise<void> {
    if (!isUuid(id)) return;
    await this.prisma.shelfEntry.deleteMany({ where: { id, userId } });
  }

  async setGoal(userId: string, input: ReadingGoalInput): Promise<void> {
    if (input.target === null) {
      await this.prisma.readingGoal.deleteMany({ where: { userId, year: input.year } });
      return;
    }
    await this.prisma.readingGoal.upsert({
      where: { userId_year: { userId, year: input.year } },
      create: { userId, year: input.year, target: input.target },
      update: { target: input.target },
      select: { year: true },
    });
  }
}
