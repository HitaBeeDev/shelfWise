import { Injectable } from "@nestjs/common";
import { PERSONAL_SHELF_SIZE } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmbeddingSimilarity } from "./embedding-similarity.service.js";
import { preferredLanguage } from "./ranking/edition-choice.js";
import { type Anchor, rankByViewed, VIEWED_DECAY } from "./ranking/similarity-ranking.js";
import type { RecommendationShelf, ShelfContext, ShelfPick } from "./shelf-signals.js";

/** Books close by meaning to what they looked at recently. */
@Injectable()
export class SimilarToViewedShelf implements RecommendationShelf {
  readonly kind = "SIMILAR_TO_VIEWED";

  constructor(
    private readonly prisma: PrismaService,
    private readonly similarity: EmbeddingSimilarity,
  ) {}

  async picks(ctx: ShelfContext): Promise<ShelfPick[]> {
    const { taken, language } = ctx;
    // Anything else would break the uuid cast.
    const viewed = ctx.viewed.filter(isUuid);
    if (viewed.length === 0) return [];
    const books = await this.prisma.product.findMany({
      where: { id: { in: [...viewed] }, isActive: true },
      select: { id: true, workId: true, title: true, language: true },
    });
    const byId = new Map(books.map((b) => [b.id, b]));
    const anchors: Anchor[] = viewed.flatMap((id, i) => {
      const book = byId.get(id);
      return book ? [{ id, title: book.title, weight: VIEWED_DECAY ** i }] : [];
    });
    if (anchors.length === 0) return [];
    const exclude = new Set([...taken, ...books.map((b) => b.workId)]);
    const rows = await this.similarity.to(anchors, exclude);
    // Guests have no purchases, so use the language of what they've viewed.
    const lang = language ?? preferredLanguage(anchors.map((a) => byId.get(a.id)!.language));
    return rankByViewed(rows, anchors, lang, PERSONAL_SHELF_SIZE).map(({ edition, anchor }) => ({
      id: edition.id,
      workId: edition.workId,
      reason: { type: "viewed", title: anchor!.title },
    }));
  }
}
