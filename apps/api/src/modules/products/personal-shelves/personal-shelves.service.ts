import { Injectable } from "@nestjs/common";
import { PERSONAL_SHELF_SIZE, type PersonalShelf, type PersonalShelves } from "@shelfwise/shared";

import type { RequestUser } from "../../../common/request-user.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { summaryMap } from "../product-summary.js";
import { MoreByAuthorsShelf } from "./more-by-authors.shelf.js";
import { NextInSeriesShelf } from "./next-in-series.shelf.js";
import { PickedForYouShelf } from "./picked-for-you.shelf.js";
import { preferredLanguage } from "./ranking/edition-choice.js";
import { ReaderHistory } from "./reader-history.service.js";
import { ReaderSignals } from "./reader-signals.service.js";
import { NO_SIGNALS, type RecommendationShelf, type ShelfPick } from "./shelf-signals.js";
import { SimilarToViewedShelf } from "./similar-to-viewed.shelf.js";

type PickedShelf = { kind: PersonalShelf["kind"]; picks: ShelfPick[] };

/**
 * Signed-in readers get recommendation shelves only after consenting to personalised
 * suggestions; without consent only Recently viewed, which they opted into separately.
 * Guests' only signals are browser lists they opted into themselves. A work appears on one
 * recommendation shelf at most and never if bought or reviewed. Not cached: it's per
 * reader and a handful of small queries.
 */
@Injectable()
export class PersonalShelvesService {
  /** In the order the page shows them; earlier shelves claim a work first. */
  private readonly recommendations: readonly RecommendationShelf[];

  constructor(
    private readonly prisma: PrismaService,
    private readonly history: ReaderHistory,
    private readonly readerSignals: ReaderSignals,
    nextInSeries: NextInSeriesShelf,
    moreByAuthors: MoreByAuthorsShelf,
    similarToViewed: SimilarToViewedShelf,
    pickedForYou: PickedForYouShelf,
  ) {
    this.recommendations = [nextInSeries, moreByAuthors, similarToViewed, pickedForYou];
  }

  async shelves(
    user: RequestUser | null,
    browserViewed: readonly string[],
    browserHidden: readonly string[] = [],
  ): Promise<PersonalShelves> {
    // No consent: none of their activity is used.
    if (user && !(await this.history.consented(user.id))) {
      const recent = await this.history.recentlyViewed(await this.history.storedViews(user.id));
      return {
        shelves: await this.withSummaries(
          recent.length > 0 ? [{ kind: "RECENTLY_VIEWED", picks: recent }] : [],
        ),
      };
    }
    const signals = user
      ? await this.readerSignals.of(user.id)
      : { ...NO_SIGNALS, dismissed: await this.history.guestDismissed(browserHidden) };
    const viewed = user ? await this.history.storedViews(user.id) : browserViewed;
    const language = preferredLanguage(signals.bought.map((b) => b.language));
    // Never suggested. Grows as shelves claim works.
    const taken = new Set(
      [...signals.bought, ...signals.rated, ...signals.dismissed].map((b) => b.workId),
    );

    const shelves: PickedShelf[] = [];
    for (const shelf of this.recommendations) {
      const picks = await shelf.picks({ signals, viewed, taken, language });
      const fresh = picks.filter((p) => !taken.has(p.workId)).slice(0, PERSONAL_SHELF_SIZE);
      for (const p of fresh) taken.add(p.workId);
      if (fresh.length > 0) shelves.push({ kind: shelf.kind, picks: fresh });
    }
    // History, not a recommendation, so its books may repeat.
    const recent = await this.history.recentlyViewed(viewed);
    if (recent.length > 0) shelves.push({ kind: "RECENTLY_VIEWED", picks: recent });

    return { shelves: await this.withSummaries(shelves) };
  }

  private async withSummaries(shelves: PickedShelf[]): Promise<PersonalShelf[]> {
    const ids = shelves.flatMap((s) => s.picks.map((p) => p.id));
    if (ids.length === 0) return [];
    const byId = await summaryMap(this.prisma, ids);
    return shelves.map(({ kind, picks }) => ({
      kind,
      books: picks.flatMap(({ id, reason }) => {
        const book = byId.get(id);
        return book ? [{ book, reason }] : [];
      }),
    }));
  }
}
