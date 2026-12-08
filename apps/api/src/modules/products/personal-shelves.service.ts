import { Injectable } from "@nestjs/common";
import {
  PERSONAL_SHELF_SIZE,
  type PersonalReason,
  type PersonalShelf,
  type PersonalShelves,
  RECENTLY_VIEWED_MAX,
} from "@shelfwise/shared";

import type { RequestUser } from "../../common/request-user.js";
import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { PURCHASED_STATUSES } from "../reviews/reviews.service.js";
import {
  type Anchor,
  authorWeights,
  chooseEdition,
  nextInSeries,
  ownedSeries,
  preferredLanguage,
  rankByAuthors,
  rankByInterests,
  rankByTaste,
  rankByViewed,
  type SimilarityRow,
  VIEWED_DECAY,
} from "./personal-ranking.js";
import { summarySelect, toSummary } from "./product-summary.js";

interface Signals {
  /** Paid or later, most recent first. */
  bought: {
    productId: string;
    workId: string;
    title: string;
    language: string;
    authorIds: string[];
    seriesId: string | null;
    seriesPosition: number | null;
  }[];
  rated: {
    productId: string;
    workId: string;
    title: string;
    authorIds: string[];
    rating: number;
  }[];
  interests: Set<string>;
  /** One edition per work stands for it. */
  dismissed: { productId: string; workId: string; title: string }[];
}

interface ShelfPick {
  id: string;
  workId: string;
  reason: PersonalReason;
}

const NO_SIGNALS: Signals = { bought: [], rated: [], interests: new Set(), dismissed: [] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const editionSelect = {
  id: true,
  workId: true,
  language: true,
  stock: true,
  outOfPrint: true,
  ratingAvg: true,
  ratingCount: true,
} satisfies Prisma.ProductSelect;

/**
 * Signed-in readers get recommendation shelves only after consenting to personalised
 * suggestions; without consent only Recently viewed, which they opted into separately.
 * Guests' only signals are browser lists they opted into themselves. A work appears on one
 * recommendation shelf at most and never if bought or reviewed. Not cached: it's per
 * reader and a handful of small queries.
 */
@Injectable()
export class PersonalShelvesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
  ) {}

  async shelves(
    user: RequestUser | null,
    browserViewed: readonly string[],
    browserHidden: readonly string[] = [],
  ): Promise<PersonalShelves> {
    // No consent: none of their activity is used.
    if (user && !(await this.consented(user.id))) {
      const recent = await this.recentlyViewed(await this.storedViews(user.id));
      return {
        shelves: await this.withSummaries(
          recent.length > 0 ? [{ kind: "RECENTLY_VIEWED", picks: recent }] : [],
        ),
      };
    }
    const signals = user
      ? await this.signals(user.id)
      : { ...NO_SIGNALS, dismissed: await this.productsByIds(browserHidden) };
    const viewed = user ? await this.storedViews(user.id) : browserViewed;
    const language = preferredLanguage(signals.bought.map((b) => b.language));
    // Never suggested. Grows as shelves claim works.
    const taken = new Set(
      [...signals.bought, ...signals.rated, ...signals.dismissed].map((b) => b.workId),
    );

    const shelves: { kind: PersonalShelf["kind"]; picks: ShelfPick[] }[] = [];
    const add = (kind: PersonalShelf["kind"], picks: ShelfPick[]) => {
      const fresh = picks.filter((p) => !taken.has(p.workId)).slice(0, PERSONAL_SHELF_SIZE);
      for (const p of fresh) taken.add(p.workId);
      if (fresh.length > 0) shelves.push({ kind, picks: fresh });
    };

    add("NEXT_IN_SERIES", await this.nextInSeries(signals, taken));
    add("MORE_BY_AUTHORS", await this.moreByAuthors(signals, taken, language));
    add("SIMILAR_TO_VIEWED", await this.similarToViewed(viewed, taken, language));
    add("PICKED_FOR_YOU", await this.pickedForYou(signals, taken, language));
    // History, not a recommendation, so its books may repeat.
    const recent = await this.recentlyViewed(viewed);
    if (recent.length > 0) shelves.push({ kind: "RECENTLY_VIEWED", picks: recent });

    return { shelves: await this.withSummaries(shelves) };
  }

  private async consented(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { personalizedAt: true },
    });
    return user?.personalizedAt != null;
  }

  private async storedViews(userId: string): Promise<string[]> {
    const rows = await this.prisma.recentlyViewed.findMany({
      where: { userId, user: { rememberViews: true } },
      orderBy: [{ viewedAt: "desc" }, { productId: "asc" }],
      take: RECENTLY_VIEWED_MAX,
      select: { productId: true },
    });
    return rows.map((r) => r.productId);
  }

  private async recentlyViewed(viewed: readonly string[]): Promise<ShelfPick[]> {
    const ids = viewed.filter((id) => UUID.test(id));
    if (ids.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true, workId: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [{ id, workId: row.workId, reason: { type: "recent" } as const }] : [];
    });
  }

  // Signals

  private async signals(userId: string): Promise<Signals> {
    const authorsOf = {
      authors: { where: { role: "AUTHOR" }, select: { authorId: true } },
    } satisfies Prisma.ProductSelect;
    const [items, reviews, interests, dismissed] = await Promise.all([
      this.prisma.orderItem.findMany({
        where: { order: { userId, status: { in: PURCHASED_STATUSES } }, productId: { not: null } },
        orderBy: [{ order: { createdAt: "desc" } }, { id: "asc" }],
        select: {
          product: {
            select: {
              id: true,
              workId: true,
              title: true,
              language: true,
              ...authorsOf,
              work: { select: { seriesId: true, seriesPosition: true, seriesCovers: true } },
            },
          },
        },
      }),
      this.prisma.review.findMany({
        where: { userId },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          rating: true,
          product: { select: { id: true, workId: true, title: true, ...authorsOf } },
        },
      }),
      this.prisma.userInterest.findMany({ where: { userId }, select: { genreId: true } }),
      this.prisma.dismissedWork.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { workId: "asc" }],
        select: {
          workId: true,
          work: {
            select: {
              editions: { orderBy: { id: "asc" }, take: 1, select: { id: true, title: true } },
            },
          },
        },
      }),
    ]);

    const seen = new Set<string>();
    const bought: Signals["bought"] = [];
    for (const { product: p } of items) {
      if (!p || seen.has(p.id)) continue;
      seen.add(p.id);
      bought.push({
        productId: p.id,
        workId: p.workId,
        title: p.title,
        language: p.language,
        authorIds: p.authors.map((a) => a.authorId),
        seriesId: p.work.seriesId,
        // A box set counts as its last volume.
        seriesPosition:
          p.work.seriesPosition ??
          (p.work.seriesCovers.length > 0 ? Math.max(...p.work.seriesCovers) : null),
      });
    }
    return {
      bought,
      rated: reviews.map(({ rating, product: p }) => ({
        productId: p.id,
        workId: p.workId,
        title: p.title,
        authorIds: p.authors.map((a) => a.authorId),
        rating,
      })),
      interests: new Set(interests.map((i) => i.genreId)),
      dismissed: dismissed.flatMap(({ workId, work }) => {
        const edition = work.editions[0];
        return edition ? [{ productId: edition.id, workId, title: edition.title }] : [];
      }),
    };
  }

  private async productsByIds(ids: readonly string[]): Promise<Signals["dismissed"]> {
    const valid = ids.filter((id) => UUID.test(id));
    if (valid.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: valid } },
      select: { id: true, workId: true, title: true },
    });
    return rows.map((r) => ({ productId: r.id, workId: r.workId, title: r.title }));
  }

  // Shelves

  private async nextInSeries(signals: Signals, taken: ReadonlySet<string>): Promise<ShelfPick[]> {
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

  private async moreByAuthors(
    signals: Signals,
    taken: ReadonlySet<string>,
    language: string | null,
  ): Promise<ShelfPick[]> {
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

  private async similarToViewed(
    viewed: readonly string[],
    taken: ReadonlySet<string>,
    language: string | null,
  ): Promise<ShelfPick[]> {
    // Anything else would break the uuid cast.
    viewed = viewed.filter((id) => UUID.test(id));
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
    const rows = await this.similarity(anchors, exclude);
    // Guests have no purchases, so use the language of what they've viewed.
    const lang = language ?? preferredLanguage(anchors.map((a) => byId.get(a.id)!.language));
    return rankByViewed(rows, anchors, lang, PERSONAL_SHELF_SIZE).map(({ edition, anchor }) => ({
      id: edition.id,
      workId: edition.workId,
      reason: { type: "viewed", title: anchor!.title },
    }));
  }

  private async pickedForYou(
    signals: Signals,
    taken: ReadonlySet<string>,
    language: string | null,
  ): Promise<ShelfPick[]> {
    const anchors = tasteAnchors(signals);
    const genres = await this.genreNames(signals.interests);
    const interestReason = (genreId: string | null): PersonalReason => ({
      type: "interest",
      genre: genres.get(genreId!) ?? "",
    });

    // Chosen genres' best rated books fill whatever liked books leave.
    const picks: ShelfPick[] = [];
    if (anchors.some((a) => a.weight > 0)) {
      const rows = await this.similarity(anchors, taken);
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

  // Queries

  /**
   * An exact scan (D7): a few thousand dot products.
   */
  private async similarity(
    anchors: readonly Anchor[],
    exclude: ReadonlySet<string>,
  ): Promise<SimilarityRow[]> {
    const rows = await this.prisma.$queryRaw<
      {
        id: string;
        workId: string;
        language: string;
        stock: number;
        ratingAvg: number;
        ratingCount: number;
        genreId: string;
        genreParentId: string | null;
        anchorId: string;
        similarity: number;
      }[]
    >(Prisma.sql`
      SELECT p.id::text, p.work_id::text AS "workId", p.language, p.stock,
        p.rating_avg::float8 AS "ratingAvg", p.rating_count AS "ratingCount",
        p.genre_id::text AS "genreId", g.parent_id::text AS "genreParentId",
        a.id::text AS "anchorId", (1 - (e.embedding <=> ae.embedding))::float8 AS similarity
      FROM unnest(${anchors.map((a) => a.id)}::uuid[]) AS a(id)
      JOIN product_embeddings ae ON ae.product_id = a.id AND ae.model = ${this.embeddings.model}
      JOIN product_embeddings e ON e.model = ${this.embeddings.model}
      JOIN products p ON p.id = e.product_id
      JOIN genres g ON g.id = p.genre_id
      WHERE p.is_active AND p.stock > 0
        AND NOT (p.work_id = ANY(${[...exclude]}::uuid[]))`);
    return rows.map((r) => ({ ...r, similarity: Number(r.similarity) }));
  }

  private async genreNames(ids: ReadonlySet<string>): Promise<Map<string, string>> {
    if (ids.size === 0) return new Map();
    const rows = await this.prisma.genre.findMany({
      where: { id: { in: [...ids] } },
      select: { id: true, name: true },
    });
    return new Map(rows.map((g) => [g.id, g.name]));
  }

  private async withSummaries(
    shelves: { kind: PersonalShelf["kind"]; picks: ShelfPick[] }[],
  ): Promise<PersonalShelf[]> {
    const ids = shelves.flatMap((s) => s.picks.map((p) => p.id));
    if (ids.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: summarySelect,
    });
    const byId = new Map(rows.map((r) => [r.id, toSummary(r)]));
    return shelves.map(({ kind, picks }) => ({
      kind,
      books: picks.flatMap(({ id, reason }) => {
        const book = byId.get(id);
        return book ? [{ book, reason }] : [];
      }),
    }));
  }
}

/**
 * Bought counts +1; a rating counts stars − 3 instead, so a bought book rated 2★ counts
 * against. "Not interested" is −1 unless the book was bought or rated, which says more.
 */
export function tasteAnchors(
  signals: Pick<Signals, "bought" | "rated"> & Partial<Pick<Signals, "dismissed">>,
): Anchor[] {
  const anchors = new Map<string, Anchor>();
  for (const d of signals.dismissed ?? [])
    anchors.set(d.productId, { id: d.productId, title: d.title, weight: -1 });
  for (const b of signals.bought)
    anchors.set(b.productId, { id: b.productId, title: b.title, weight: 1 });
  for (const r of signals.rated)
    anchors.set(r.productId, { id: r.productId, title: r.title, weight: r.rating - 3 });
  return [...anchors.values()].filter((a) => a.weight !== 0);
}
