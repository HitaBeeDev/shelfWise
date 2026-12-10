import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { type ShelfEntry, type ShelfUpdateInput } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { BookshelfService } from "./bookshelf.service.js";
import { assertEditable, pagesAfter } from "./shelf-edit-rules.js";
import { findActiveEdition } from "./shelf-edition.js";
import { entrySelect } from "./shelf-entry-view.js";
import { NO_ENTRY, OTHER_TITLE } from "./shelf-errors.js";
import { nextProgress, progressData, progressOf } from "./shelf-progress.js";

/** Changes one entry: its edition, progress, rating, notes and tags. */
@Injectable()
export class ShelfEntryEditor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shelf: BookshelfService,
  ) {}

  async update(userId: string, id: string, input: ShelfUpdateInput): Promise<ShelfEntry> {
    const row = isUuid(id)
      ? await this.prisma.shelfEntry.findFirst({
          where: { id, userId },
          select: { ...entrySelect, product: { select: { pages: true, workId: true } } },
        })
      : null;
    if (!row) throw new NotFoundException(NO_ENTRY);
    const fromShop = row.workId !== null;
    assertEditable(fromShop, input);
    let edition: { id: string; pages: number } | null = null;
    if (fromShop && input.productId !== undefined && input.productId !== row.productId) {
      const product = await findActiveEdition(this.prisma, input.productId);
      if (product.workId !== row.workId) throw new BadRequestException(OTHER_TITLE);
      edition = product;
    }
    const pages = pagesAfter(
      fromShop,
      input,
      { pages: row.pages, shopPages: row.product?.pages ?? null },
      edition?.pages ?? null,
    );
    const progress = nextProgress(progressOf(row), input, pages);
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
        ...progressData(progress),
        owned: input.owned,
        rating: input.rating,
        notes: input.notes === undefined ? undefined : input.notes || null,
        tags: input.tags,
      },
      select: { id: true },
    });
    return this.shelf.entry(userId, id);
  }
}
