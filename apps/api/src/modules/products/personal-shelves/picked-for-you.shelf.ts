import { Injectable } from "@nestjs/common";
import { PERSONAL_SHELF_SIZE, type PersonalReason } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmbeddingSimilarity } from "./embedding-similarity.service.js";
import { rankByInterests, rankByTaste } from "./ranking/taste-ranking.js";
import {
  editionSelect,
  type RecommendationShelf,
  type ShelfContext,
  type ShelfPick,
  tasteAnchors,
} from "./shelf-signals.js";

/** Close to everything they liked; their chosen genres' best rated books fill the rest. */
@Injectable()
export class PickedForYouShelf implements RecommendationShelf {
  readonly kind = "PICKED_FOR_YOU";

  constructor(
    private readonly prisma: PrismaService,
    private readonly similarity: EmbeddingSimilarity,
  ) {}

  async picks({ signals, taken, language }: ShelfContext): Promise<ShelfPick[]> {
    const anchors = tasteAnchors(signals);
    const genres = await this.genreNames(signals.interests);
    const interestReason = (genreId: string | null): PersonalReason => ({
      type: "interest",
      genre: genres.get(genreId!) ?? "",
    });

    // Chosen genres' best rated books fill whatever liked books leave.
    const picks: ShelfPick[] = [];
    if (anchors.some((a) => a.weight > 0)) {
      const rows = await this.similarity.to(anchors, taken);
      for (const { edition, anchor, interestGenreId } of rankByTaste(
        rows,
        anchors,
        signals.interests,
        language,
        PERSONAL_SHELF_SIZE,
      )) {
        picks.push({
          id: edition.id,
          workId: edition.workId,
          reason: anchor ? { type: "liked", title: anchor.title } : interestReason(interestGenreId),
        });
      }
    }
    if (picks.length >= PERSONAL_SHELF_SIZE || signals.interests.size === 0) return picks;

    const exclude = [...taken, ...picks.map((p) => p.workId)];
    const rows = await this.prisma.product.findMany({
      where: {
        isActive: true,
        stock: { gt: 0 },
        workId: { notIn: exclude },
        OR: [
          { genreId: { in: [...signals.interests] } },
          { genre: { parentId: { in: [...signals.interests] } } },
        ],
      },
      select: { ...editionSelect, genreId: true, genre: { select: { parentId: true } } },
    });
    const fill = rankByInterests(
      rows.map(({ genre, ...r }) => ({ ...r, genreParentId: genre.parentId })),
      signals.interests,
      language,
      PERSONAL_SHELF_SIZE - picks.length,
    );
    return [
      ...picks,
      ...fill.map(({ edition, interestGenreId }) => ({
        id: edition.id,
        workId: edition.workId,
        reason: interestReason(interestGenreId),
      })),
    ];
  }

  private async genreNames(ids: ReadonlySet<string>): Promise<Map<string, string>> {
    if (ids.size === 0) return new Map();
    const rows = await this.prisma.genre.findMany({
      where: { id: { in: [...ids] } },
      select: { id: true, name: true },
    });
    return new Map(rows.map((g) => [g.id, g.name]));
  }
}
