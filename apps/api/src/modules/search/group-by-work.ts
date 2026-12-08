import type { BookFormat } from "@shelfwise/shared";

import type { FusedHit } from "./rank-fusion.js";

export interface Edition {
  id: string;
  workId: string;
  slug: string;
  format: BookFormat;
  priceCents: number;
  stock: number;
  pages: number;
  ratingAvg: number;
  ratingCount: number;
}

export interface WorkResult {
  /** The cheapest matching edition. */
  edition: Edition;
  /** The best edition's fused score. */
  score: number;
  ranks: Record<string, number>;
  alsoAvailableIn: Pick<Edition, "slug" | "format" | "priceCents">[];
}

/**
 * One result per work. Works rank by their best edition's score, not the sum: editions
 * have near-identical text, and summing would reward a book for having two. When some
 * editions matched by their own title, only those are shown, so "Der Astronaut" shows the
 * German edition even if the cheaper English one matched a word of its description.
 */
export function groupByWork(
  fused: readonly FusedHit[],
  matched: ReadonlyMap<string, Edition>,
  editionsByWork: ReadonlyMap<string, readonly Edition[]>,
): WorkResult[] {
  const position = new Map(fused.map((hit, i) => [hit.id, i]));
  const works = new Map<string, { hits: FusedHit[]; editions: Edition[] }>();
  for (const hit of fused) {
    const edition = matched.get(hit.id);
    if (!edition) continue; // deactivated since the search ran
    const work = works.get(edition.workId) ?? { hits: [], editions: [] };
    work.hits.push(hit);
    work.editions.push(edition);
    works.set(edition.workId, work);
  }

  const results = [...works.entries()].map(([workId, { hits, editions }]) => {
    const byTitle = editions.filter((e) => hits.find((h) => h.id === e.id)!.ranks.title);
    const shown = [...(byTitle.length > 0 ? byTitle : editions)].sort(
      (a, b) =>
        a.priceCents - b.priceCents ||
        position.get(a.id)! - position.get(b.id)! ||
        (a.id < b.id ? -1 : 1),
    )[0]!;
    const others = (editionsByWork.get(workId) ?? [])
      .filter((e) => e.id !== shown.id && e.stock > 0)
      .sort((a, b) => a.priceCents - b.priceCents || (a.id < b.id ? -1 : 1));
    return {
      edition: shown,
      score: Math.max(...hits.map((h) => h.score)),
      ranks: hits.find((h) => h.id === shown.id)!.ranks,
      alsoAvailableIn: others.map(({ slug, format, priceCents }) => ({ slug, format, priceCents })),
      firstSeen: Math.min(...hits.map((h) => position.get(h.id)!)),
    };
  });

  return results
    .sort((a, b) => b.score - a.score || a.firstSeen - b.firstSeen)
    .map(({ firstSeen: _first, ...result }) => result);
}
