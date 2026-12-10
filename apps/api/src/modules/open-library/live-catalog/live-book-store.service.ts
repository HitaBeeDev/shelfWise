import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { isUniqueViolation } from "../../../prisma/prisma-errors.js";
import type { ProviderBook } from "../book-provider.js";
import { createLiveBook } from "./live-book-rows.js";

const SAVE_ATTEMPTS = 3;

export interface SavedBook {
  isbn: string;
  id: string;
  created: boolean;
}

/** Saves one book; null when it has no shop genre or kept clashing. */
@Injectable()
export class LiveBookStore {
  private readonly log = new Logger("LiveCatalog");
  private genreIds: Promise<Map<string, string>> | undefined;

  constructor(private readonly prisma: PrismaService) {}

  /**
   * A unique-key clash means a row this book needs was saved at the same moment, typically
   * an author or work shared by books of one page (three of four Percival Everett books were
   * once lost this way). Retrying finds the row in place.
   */
  async saveOne(
    book: ProviderBook,
  ): Promise<{ isbn: string; id: string; created: boolean } | null> {
    const genreId = (await this.genres()).get(book.genre ?? "");
    if (!genreId) return null;
    for (let attempt = 1; ; attempt++) {
      try {
        const id = await this.prisma.$transaction((tx) => createLiveBook(tx, book, genreId));
        return { isbn: book.isbn, id, created: true };
      } catch (error) {
        if (!isUniqueViolation(error)) {
          throw error;
        }
        const row = await this.prisma.product.findUnique({
          where: { isbn: book.isbn },
          select: { id: true },
        });
        if (row) return { isbn: book.isbn, id: row.id, created: false };
        if (attempt === SAVE_ATTEMPTS) {
          this.log.warn(`Couldn't save ${book.isbn} (${book.title}): ${error.message}`);
          return null;
        }
      }
    }
  }

  private genres(): Promise<Map<string, string>> {
    this.genreIds ??= this.prisma.genre
      .findMany({ select: { id: true, slug: true } })
      .then((rows) => new Map(rows.map((g) => [g.slug, g.id])))
      .catch((error: unknown) => {
        this.genreIds = undefined;
        throw error;
      });
    return this.genreIds;
  }
}
