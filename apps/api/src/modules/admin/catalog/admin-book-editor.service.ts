import { Injectable } from "@nestjs/common";
import type { AdminBook, BookInput, BookUpdateInput } from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import { fieldError } from "../../../common/field-error.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { isUniqueViolation } from "../../../prisma/prisma-errors.js";
import { EmbeddingsQueue } from "../../../queues/embeddings.queue.js";
import { InventoryQueue } from "../../../queues/inventory.queue.js";
import { AdminBooksService } from "./admin-books.service.js";
import { bookCacheTags } from "./book-cache-tags.js";
import {
  assertGenre,
  assertIsbnFree,
  bookCredits,
  ISBN_TAKEN,
  resolveWork,
} from "./book-form-checks.js";
import { affectsAlerts, bookUpdateData, newBookData } from "./book-row-data.js";

/** Creating and editing books. Slugs never change, so links keep working. */
@Injectable()
export class AdminBookEditor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly books: AdminBooksService,
    private readonly cache: CacheInvalidationService,
    private readonly embeddings: EmbeddingsQueue,
    private readonly inventory: InventoryQueue,
  ) {}

  async createBook(input: BookInput): Promise<AdminBook> {
    const id = await this.writeBook(async (tx) => {
      await assertIsbnFree(tx, input.isbn);
      await assertGenre(tx, input.genreId);
      const credits = await bookCredits(tx, input.authors);
      const workId = await resolveWork(tx, input.work);
      const product = await tx.product.create({
        data: await newBookData(tx, input, workId, credits),
        select: { id: true },
      });
      return product.id;
    });
    await this.cache.invalidate(await bookCacheTags(this.prisma, id));
    await this.embeddings.enqueueIfChanged([id]);
    await this.inventory.enqueueStockCheck([id]); // may start below its threshold
    return this.books.getBook(id);
  }

  async updateBook(id: string, input: BookUpdateInput): Promise<AdminBook> {
    await this.books.getBook(id);
    // The old genre, work and authors need clearing too.
    const before = await bookCacheTags(this.prisma, id);
    await this.writeBook(async (tx) => {
      if (input.isbn !== undefined) await assertIsbnFree(tx, input.isbn, id);
      if (input.genreId !== undefined) await assertGenre(tx, input.genreId);
      const credits = input.authors && (await bookCredits(tx, input.authors));
      const workId = input.work && (await resolveWork(tx, input.work));
      if (credits) await tx.productAuthor.deleteMany({ where: { productId: id } });
      if (input.customCover !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id, position: 0 } });
      }
      await tx.product.update({
        where: { id },
        data: bookUpdateData(input, workId, credits),
        select: { id: true },
      });
      return id;
    });
    await this.cache.invalidate([...before, ...(await bookCacheTags(this.prisma, id))]);
    await this.embeddings.enqueueIfChanged([id]);
    if (affectsAlerts(input)) await this.inventory.enqueueStockCheck([id]);
    return this.books.getBook(id);
  }

  /** An ISBN another request took meanwhile becomes the same 409. */
  private async writeBook(fn: (tx: Prisma.TransactionClient) => Promise<string>): Promise<string> {
    try {
      return await this.prisma.$transaction(fn);
    } catch (error) {
      if (isUniqueViolation(error)) throw fieldError(409, "isbn", ISBN_TAKEN);
      throw error;
    }
  }
}
