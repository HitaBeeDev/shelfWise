import type { PersonalReason, PersonalShelf } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import type { Anchor } from "./ranking/similarity-ranking.js";

export interface Signals {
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

export interface ShelfPick {
  id: string;
  workId: string;
  reason: PersonalReason;
}

export const NO_SIGNALS: Signals = { bought: [], rated: [], interests: new Set(), dismissed: [] };

/** The edition fields every shelf ranks on. */
export const editionSelect = {
  id: true,
  workId: true,
  language: true,
  stock: true,
  outOfPrint: true,
  ratingAvg: true,
  ratingCount: true,
} satisfies Prisma.ProductSelect;

export interface ShelfContext {
  signals: Signals;
  viewed: readonly string[];
  /** Works never suggested: bought, rated, dismissed, or already on an earlier shelf. */
  taken: ReadonlySet<string>;
  /** The language most of their purchases are in. */
  language: string | null;
}

/** One recommendation shelf; the service fills them in order, each work on one shelf at most. */
export interface RecommendationShelf {
  readonly kind: PersonalShelf["kind"];
  picks(ctx: ShelfContext): Promise<ShelfPick[]>;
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
