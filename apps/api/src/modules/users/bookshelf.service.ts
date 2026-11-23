import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type Bookshelf,
  type ReadingGoalInput,
  SHELF_MAX,
  type ShelfAddInput,
  type ShelfBook,
  type ShelfEntry,
  type ShelfImportInput,
  type ShelfImportResult,
  type ShelfUpdateInput,
} from "@shelfwise/shared";

import { addDays, berlinDate } from "../../common/berlin-days.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import {
  applyStatus,
  mergeImport,
  outsideKey,
  type Progress,
  progressProblem,
} from "./bookshelf-rules.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const NO_ENTRY = "That book isn't on your shelf.";
export const NO_BOOK = "No book with that id.";
export const ON_SHELF = "This book is on your shelf already.";
export const SHELF_FULL = `Your bookshelf is full (${SHELF_MAX} books). Remove some first.`;
export const OTHER_TITLE = "That's a different book. Add it as its own entry.";
export const SHOP_FIELDS = "Title, author, ISBN and pages come from the shop for this book.";
/** Orders that count as bought (as for "volumes you own" on series pages). */
const PAID_OR_LATER = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"] as const;

const entrySelect = {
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
type EntryRow = Prisma.ShelfEntryGetPayload<{ select: typeof entrySelect }>;

/** `@db.Date` comes back as UTC midnight. */
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const toDate = (d: string | null | undefined) =>
  d === undefined ? undefined : d === null ? null : new Date(`${d}T00:00:00Z`);

function toEntry(row: EntryRow, bought: ReadonlySet<string>): ShelfEntry {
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

const progressOf = (row: {
  status: Progress["status"];
  startedOn: Date | null;
  finishedOn: Date | null;
  currentPage: number | null;
}): Progress => ({
  status: row.status,
  startedOn: day(row.startedOn),
  finishedOn: day(row.finishedOn),
  currentPage: row.currentPage,
});

/**
 * ★ Bookshelf (CHECKLIST 25.6): a private record of reading, per account. Shop books are
 * one entry per title (the reader can switch editions); books from elsewhere are typed in
 * or imported. Orders never write here (buying isn't reading); they're only read to say
 * "bought here" and, on the book page, "you already own this".
 *
 * Status changes fill dates the way a reader expects (`applyStatus`); the result is
 * checked as a whole (dates in order, not in the future, page within the book). Every
 * query is scoped to the owner.
 */
@Injectable()
export class BookshelfService {
  constructor(private readonly prisma: PrismaService) {}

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
      this.boughtWorks(userId),
    ]);
    const tags = [...new Set(rows.flatMap((r) => r.tags))].sort((a, b) => a.localeCompare(b));
    return { entries: rows.map((r) => toEntry(r, bought)), tags, goals };
  }

  async book(userId: string, productId: string): Promise<ShelfBook> {
    const product = UUID.test(productId)
      ? await this.prisma.product.findUnique({ where: { id: productId }, select: { workId: true } })
      : null;
    if (!product) throw new NotFoundException(NO_BOOK);
    const [row, items] = await Promise.all([
      this.prisma.shelfEntry.findUnique({
        where: { userId_workId: { userId, workId: product.workId } },
        select: entrySelect,
      }),
      this.prisma.orderItem.findMany({
        where: {
          order: { userId, status: { in: [...PAID_OR_LATER] } },
          product: { workId: product.workId },
        },
        orderBy: [{ order: { createdAt: "desc" } }, { id: "asc" }],
        select: {
          productId: true,
          product: { select: { format: true } },
          order: { select: { number: true, createdAt: true } },
        },
      }),
    ]);
    const purchases = items.flatMap((i) =>
      i.productId && i.product
        ? [
            {
              orderNumber: i.order.number,
              orderedAt: i.order.createdAt.toISOString(),
              productId: i.productId,
              format: i.product.format,
            },
          ]
        : [],
    );
    const bought = new Set(purchases.length > 0 ? [product.workId] : []);
    return { entry: row && toEntry(row, bought), purchases };
  }

  async add(userId: string, input: ShelfAddInput): Promise<ShelfEntry> {
    const count = await this.prisma.shelfEntry.count({ where: { userId } });
    if (count >= SHELF_MAX) throw new ConflictException(SHELF_FULL);
    const product = input.productId ? await this.activeProduct(input.productId) : null;
    const pages = product?.pages ?? input.pages ?? null;
    const progress = this.checked(
      applyStatus(
        { status: null, startedOn: null, finishedOn: null, currentPage: null },
        {
          status: input.status,
          startedOn: input.startedOn,
          finishedOn: input.finishedOn,
          currentPage: input.currentPage,
        },
        this.today(),
        pages,
      ),
      pages,
    );
    try {
      const row = await this.prisma.shelfEntry.create({
        data: {
          userId,
          ...(product
            ? { productId: product.id, workId: product.workId }
            : {
                title: input.title!,
                author: input.author!,
                isbn: input.isbn ?? null,
                pages: input.pages ?? null,
              }),
          ...this.progressData(progress),
          owned: input.owned ?? false,
          rating: input.rating ?? null,
          notes: input.notes || null,
          tags: input.tags ?? [],
        },
        select: { id: true },
      });
      return await this.entry(userId, row.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException(ON_SHELF);
      }
      throw error;
    }
  }

  async update(userId: string, id: string, input: ShelfUpdateInput): Promise<ShelfEntry> {
    const row = UUID.test(id)
      ? await this.prisma.shelfEntry.findFirst({
          where: { id, userId },
          select: { ...entrySelect, product: { select: { pages: true, workId: true } } },
        })
      : null;
    if (!row) throw new NotFoundException(NO_ENTRY);
    const fromShop = row.workId !== null;
    if (fromShop) {
      if (
        input.title !== undefined ||
        input.author !== undefined ||
        input.isbn !== undefined ||
        input.pages !== undefined
      ) {
        throw new BadRequestException(SHOP_FIELDS);
      }
    } else if (input.productId !== undefined) {
      throw new BadRequestException(OTHER_TITLE);
    }
    let edition: { id: string; pages: number } | null = null;
    if (fromShop && input.productId !== undefined && input.productId !== row.productId) {
      const product = await this.activeProduct(input.productId);
      if (product.workId !== row.workId) throw new BadRequestException(OTHER_TITLE);
      edition = product;
    }
    const pages = fromShop
      ? (edition?.pages ?? row.product?.pages ?? null)
      : input.pages === undefined
        ? row.pages
        : input.pages;
    const progress = this.checked(
      applyStatus(
        progressOf(row),
        {
          status: input.status,
          startedOn: input.startedOn,
          finishedOn: input.finishedOn,
          currentPage: input.currentPage,
        },
        this.today(),
        pages,
      ),
      pages,
    );
    await this.prisma.shelfEntry.update({
      where: { id },
      data: {
        ...(edition && { productId: edition.id }),
        ...(!fromShop && {
          title: input.title,
          author: input.author,
          isbn: input.isbn,
          pages: input.pages,
        }),
        ...this.progressData(progress),
        owned: input.owned,
        rating: input.rating,
        notes: input.notes === undefined ? undefined : input.notes || null,
        tags: input.tags,
      },
      select: { id: true },
    });
    return this.entry(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    if (!UUID.test(id)) return;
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

  /**
   * ★ Import (CHECKLIST 25.6): rows the website read from a CSV (ours or Goodreads). An
   * ISBN the shop sells makes a shop entry (one per title); the rest are books from
   * elsewhere, matched by ISBN or by title + author. A book already on the shelf keeps
   * what the reader set (`mergeImport` fills only empty fields). Rows past the shelf's
   * limit are skipped. One transaction: all or nothing.
   */
  async import(userId: string, input: ShelfImportInput): Promise<ShelfImportResult> {
    const { rows } = input;
    const isbns = [...new Set(rows.flatMap((r) => (r.isbn ? [r.isbn] : [])))];
    const products = await this.prisma.product.findMany({
      where: { isbn: { in: isbns }, isActive: true },
      select: { id: true, isbn: true, workId: true, pages: true },
    });
    const byIsbn = new Map(products.map((p) => [p.isbn, p]));

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.shelfEntry.findMany({
        where: { userId },
        select: {
          id: true,
          workId: true,
          title: true,
          author: true,
          isbn: true,
          status: true,
          owned: true,
          startedOn: true,
          finishedOn: true,
          rating: true,
          notes: true,
          tags: true,
        },
      });
      type Known = (typeof existing)[number];
      const byWork = new Map<string, Known>();
      const byOutside = new Map<string, Known>();
      const remember = (e: Known) => {
        if (e.workId) byWork.set(e.workId, e);
        else {
          byOutside.set(outsideKey(e.title ?? "", e.author ?? ""), e);
          if (e.isbn) byOutside.set(`isbn:${e.isbn}`, e);
        }
      };
      existing.forEach(remember);
      let room = SHELF_MAX - existing.length;
      const result = { added: 0, merged: 0, matched: 0, skipped: 0 };

      for (const row of rows) {
        const product = row.isbn ? byIsbn.get(row.isbn) : undefined;
        if (product) result.matched++;
        const known = product
          ? byWork.get(product.workId)
          : (row.isbn && byOutside.get(`isbn:${row.isbn}`)) ||
            byOutside.get(outsideKey(row.title, row.author));
        const incoming = {
          status: row.status,
          owned: row.owned,
          startedOn: row.startedOn,
          finishedOn: row.finishedOn,
          rating: row.rating,
          notes: row.notes || null,
          tags: row.tags,
        };
        if (known) {
          const change = mergeImport(
            { ...known, startedOn: day(known.startedOn), finishedOn: day(known.finishedOn) },
            incoming,
          );
          if (Object.keys(change).length > 0) {
            await tx.shelfEntry.update({
              where: { id: known.id },
              data: {
                ...change,
                startedOn: toDate(change.startedOn),
                finishedOn: toDate(change.finishedOn),
              },
              select: { id: true },
            });
            Object.assign(known, {
              ...change,
              ...(change.startedOn !== undefined && { startedOn: toDate(change.startedOn) }),
              ...(change.finishedOn !== undefined && { finishedOn: toDate(change.finishedOn) }),
            });
          }
          result.merged++;
          continue;
        }
        if (room <= 0) {
          result.skipped++;
          continue;
        }
        const pages = product ? product.pages : row.pages;
        const currentPage = row.status === "READ" && pages !== null ? pages : null;
        const created = await tx.shelfEntry.create({
          data: {
            userId,
            ...(product
              ? { productId: product.id, workId: product.workId }
              : { title: row.title, author: row.author, isbn: row.isbn, pages: row.pages }),
            ...incoming,
            startedOn: toDate(row.startedOn),
            finishedOn: toDate(row.finishedOn),
            currentPage,
          },
          select: {
            id: true,
            workId: true,
            title: true,
            author: true,
            isbn: true,
            status: true,
            owned: true,
            startedOn: true,
            finishedOn: true,
            rating: true,
            notes: true,
            tags: true,
          },
        });
        remember(created);
        room--;
        result.added++;
      }
      return result;
    });
  }

  private async entry(userId: string, id: string): Promise<ShelfEntry> {
    const row = await this.prisma.shelfEntry.findFirstOrThrow({
      where: { id, userId },
      select: entrySelect,
    });
    const bought = row.workId ? await this.boughtWorks(userId, row.workId) : new Set<string>();
    return toEntry(row, bought);
  }

  /** Works with an edition in one of this reader's paid orders. */
  private async boughtWorks(userId: string, workId?: string): Promise<Set<string>> {
    const rows = await this.prisma.product.findMany({
      where: {
        ...(workId && { workId }),
        orderItems: { some: { order: { userId, status: { in: [...PAID_OR_LATER] } } } },
      },
      distinct: ["workId"],
      select: { workId: true },
    });
    return new Set(rows.map((r) => r.workId));
  }

  private async activeProduct(productId: string) {
    const product = UUID.test(productId)
      ? await this.prisma.product.findFirst({
          where: { id: productId, isActive: true },
          select: { id: true, workId: true, pages: true },
        })
      : null;
    if (!product) throw new NotFoundException(NO_BOOK);
    return product;
  }

  /** "Today" for dates: the shop's day; a reader a day ahead (time zones) is let through. */
  private today(): string {
    return berlinDate(new Date());
  }

  private checked(progress: Progress, pages: number | null): Progress {
    const problem = progressProblem(progress, pages, addDays(this.today(), 1));
    if (problem) throw new BadRequestException(problem);
    return progress;
  }

  private progressData(p: Progress) {
    return {
      status: p.status,
      startedOn: toDate(p.startedOn),
      finishedOn: toDate(p.finishedOn),
      currentPage: p.currentPage,
    };
  }
}
