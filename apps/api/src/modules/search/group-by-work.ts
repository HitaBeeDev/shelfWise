import type { BookFormat } from "@shelfwise/shared";

import type { FusedHit } from "./rank-fusion.js";

/** An edition as the grouping needs it. */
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
  /** The edition shown for the work: the cheapest matching one. */
  edition: Edition;
  /** The work's best fused score: its rank in the results. */
  score: number;
  /** Fused ranks of the shown edition, for "why this result". */
  ranks: Record<string, number>;
  /** "Also in hardcover": the work's other in-stock editions, cheapest first. */
  alsoAvailableIn: Pick<Edition, "slug" | "format" | "priceCents">[];
}

/**
 * One result per work (CHECKLIST 12.3): a book's paperback and hardcover are the same
 * book, so they share one slot instead of crowding the page.
 *
 * - Works are ordered by their **best** edition's score, not the sum: two editions have
 *   near-identical text, and summing would reward a book for having two.
 * - The shown edition is the cheapest of the editions that matched (all in stock, the
 *   hard filters see to that); ties go to the better-ranked one. When some matched by
 *   their own title, only those count: "Der Astronaut" shows the German edition even
 *   when the English one, cheaper, matched on a word of its description.
 * - `alsoAvailableIn` lists the work's other in-stock editions, whether or not they
 *   matched: they're information ("also in hardcover, €24"), not results.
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
    if (!edition) continue; // details not loaded: deactivated meanwhile, skip it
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

  // Fused order is already best-first; equal scores keep it.
  return results
    .sort((a, b) => b.score - a.score || a.firstSeen - b.firstSeen)
    .map(({ firstSeen: _first, ...result }) => result);
}
