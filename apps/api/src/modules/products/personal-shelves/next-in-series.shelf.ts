import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { chooseEdition } from "./ranking/edition-choice.js";
import { nextInSeries, ownedSeries } from "./ranking/series-ranking.js";
import {
  editionSelect,
  type RecommendationShelf,
  type ShelfContext,
  type ShelfPick,
} from "./shelf-signals.js";

/** The next volume of every series they bought from. */
@Injectable()
export class NextInSeriesShelf implements RecommendationShelf {
  readonly kind = "NEXT_IN_SERIES";

  constructor(private readonly prisma: PrismaService) {}

  async picks({ signals, taken }: ShelfContext): Promise<ShelfPick[]> {
    const owned = ownedSeries(
      signals.bought.map((b) => ({ seriesId: b.seriesId, position: b.seriesPosition })),
    );
    if (owned.length === 0) return [];
    const works = await this.prisma.work.findMany({
      where: { seriesId: { in: owned.map((s) => s.seriesId) }, seriesPosition: { not: null } },
      select: {
        id: true,
        seriesId: true,
        seriesPosition: true,
        series: { select: { name: true } },
        // Sold out is fine (they can ask to be notified); out of print isn't.
        editions: {
          where: { isActive: true, OR: [{ stock: { gt: 0 } }, { outOfPrint: false }] },
          select: editionSelect,
        },
      },
    });
    const buyable = works.filter((w) => w.editions.length > 0);
    const next = nextInSeries(
      owned,
      buyable.map((w) => ({ workId: w.id, seriesId: w.seriesId!, position: w.seriesPosition! })),
      taken,
    );
    const byId = new Map(buyable.map((w) => [w.id, w]));
    return next.map(({ workId, seriesId, position }) => {
      const work = byId.get(workId)!;
      const language = signals.bought.find((b) => b.seriesId === seriesId)?.language ?? null;
      const edition = chooseEdition(work.editions, language)!;
      return {
        id: edition.id,
        workId,
        reason: { type: "series", series: work.series!.name, position },
      };
    });
  }
}
