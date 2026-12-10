import { Injectable } from "@nestjs/common";
import { PERSONAL_SHELF_SIZE } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { authorWeights, rankByAuthors } from "./ranking/author-ranking.js";
import {
  editionSelect,
  type RecommendationShelf,
  type ShelfContext,
  type ShelfPick,
} from "./shelf-signals.js";

/** Other books by the authors they bought or rated well. */
@Injectable()
export class MoreByAuthorsShelf implements RecommendationShelf {
  readonly kind = "MORE_BY_AUTHORS";

  constructor(private readonly prisma: PrismaService) {}

  async picks({ signals, taken, language }: ShelfContext): Promise<ShelfPick[]> {
    const weights = authorWeights(signals.bought, signals.rated);
    if (weights.size === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: {
        isActive: true,
        stock: { gt: 0 },
        workId: { notIn: [...taken] },
        authors: { some: { role: "AUTHOR", authorId: { in: [...weights.keys()] } } },
      },
      select: {
        ...editionSelect,
        authors: { where: { role: "AUTHOR" }, select: { authorId: true } },
      },
    });
    const ranked = rankByAuthors(
      rows.map((r) => ({ ...r, authorIds: r.authors.map((a) => a.authorId) })),
      weights,
      language,
      PERSONAL_SHELF_SIZE,
    );
    const authors = await this.prisma.author.findMany({
      where: { id: { in: ranked.map((r) => r.authorId) } },
      select: { id: true, slug: true, name: true },
    });
    const byId = new Map(authors.map((a) => [a.id, a]));
    return ranked.map(({ edition, authorId }) => {
      const { slug, name } = byId.get(authorId)!;
      return {
        id: edition.id,
        workId: edition.workId,
        reason: { type: "author", author: { slug, name } },
      };
    });
  }
}
