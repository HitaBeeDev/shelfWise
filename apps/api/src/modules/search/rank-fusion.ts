/**
 * Reciprocal Rank Fusion. Only ranks are used: cosine distance, ts_rank and trigram
 * similarity live on different scales. k = 60 (Cormack et al., 2009) keeps any single list
 * from dominating; appearing in several lists adds up.
 */

export const RRF_K = 60;

export interface FusedHit {
  id: string;
  score: number;
  /** 1-based; absent where the book wasn't listed. */
  ranks: Record<string, number>;
}

export function reciprocalRankFusion(
  lists: Record<string, readonly { id: string }[]>,
  k = RRF_K,
): FusedHit[] {
  if (!(k > 0)) throw new Error("k must be positive");
  const fused = new Map<string, FusedHit>();
  for (const [name, list] of Object.entries(lists)) {
    let rank = 0;
    const seen = new Set<string>();
    for (const { id } of list) {
      if (seen.has(id)) continue; // one vote per list, at the best rank
      seen.add(id);
      rank += 1;
      const hit = fused.get(id) ?? { id, score: 0, ranks: {} };
      hit.score += 1 / (k + rank);
      hit.ranks[name] = rank;
      fused.set(id, hit);
    }
  }
  const bestRank = (hit: FusedHit) => Math.min(...Object.values(hit.ranks));
  // Ties go to the better single rank, then the id, so pages are stable.
  return [...fused.values()].sort(
    (a, b) => b.score - a.score || bestRank(a) - bestRank(b) || (a.id < b.id ? -1 : 1),
  );
}
