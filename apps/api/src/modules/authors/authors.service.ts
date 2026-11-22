import { Injectable, NotFoundException } from "@nestjs/common";
import type { AuthorDetail } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { authorSelect, toAuthor } from "./author-row.js";

@Injectable()
export class AuthorsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The author and every active edition they're credited on (any role), newest first.
   * Out-of-stock books stay listed; the card shows them as unavailable.
   */
  async get(slug: string): Promise<AuthorDetail> {
    const author = await this.prisma.author.findUnique({
      where: { slug },
      select: authorSelect,
    });
    if (!author) throw new NotFoundException("No author with that slug.");
    const books = await this.prisma.product.findMany({
      where: { isActive: true, authors: { some: { authorId: author.id } } },
      select: summarySelect,
      orderBy: [{ publishedYear: "desc" }, { id: "asc" }],
    });
    return { ...toAuthor(author), books: books.map(toSummary) };
  }
}
