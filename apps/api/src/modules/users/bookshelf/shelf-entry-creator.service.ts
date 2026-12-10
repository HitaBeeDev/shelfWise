import { ConflictException, Injectable } from "@nestjs/common";
import { SHELF_MAX, type ShelfAddInput, type ShelfEntry } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { isUniqueViolation } from "../../../prisma/prisma-errors.js";
import { BookshelfService } from "./bookshelf.service.js";
import { findActiveEdition } from "./shelf-edition.js";
import { ON_SHELF, SHELF_FULL } from "./shelf-errors.js";
import { nextProgress, NO_PROGRESS, progressData } from "./shelf-progress.js";

/** Puts a book on the shelf: a shop edition, or one from elsewhere typed in. */
@Injectable()
export class ShelfEntryCreator {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shelf: BookshelfService,
  ) {}

  async add(userId: string, input: ShelfAddInput): Promise<ShelfEntry> {
    const count = await this.prisma.shelfEntry.count({ where: { userId } });
    if (count >= SHELF_MAX) throw new ConflictException(SHELF_FULL);
    const product = input.productId ? await findActiveEdition(this.prisma, input.productId) : null;
    const progress = nextProgress(NO_PROGRESS, input, product?.pages ?? input.pages ?? null);
    const book = product
      ? { productId: product.id, workId: product.workId }
      : {
          title: input.title ?? "",
          author: input.author ?? "",
          isbn: input.isbn ?? null,
          pages: input.pages ?? null,
        };
    try {
      const row = await this.prisma.shelfEntry.create({
        data: {
          userId,
          ...book,
          ...progressData(progress),
          owned: input.owned ?? false,
          rating: input.rating ?? null,
          notes: input.notes || null,
          tags: input.tags ?? [],
        },
        select: { id: true },
      });
      return await this.shelf.entry(userId, row.id);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(ON_SHELF);
      throw error;
    }
  }
}
