/**
 * ★ Reciprocal Rank Fusion (CHECKLIST 12.3): merges the vector, full-text and title lists
 * into one ranking. Each list votes `1 / (k + rank)` for every book it contains (rank 1 =
 * its best); a book's score is the sum of its votes.
 *
 * Only ranks are used, never the raw scores: cosine distance, ts_rank and trigram
 * similarity live on different scales, and ranks make them comparable without tuning.
 * k = 60 (Cormack et al., 2009) keeps any single list from dominating: being #1 in one
 * list is worth little more than #5, but appearing in several lists adds up.
 */

export const RRF_K = 60;

export interface FusedHit {
  id: string;
  score: number;
  /** 1-based rank in each input list, by list name; absent where the book wasn't listed. */
  ranks: Record<string, number>;
}

/** Named, best-first lists of ids, e.g. `{ vector: [...], fullText: [...], title: [...] }`. */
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
      if (seen.has(id)) continue; // a list votes once per book, at its best rank
      seen.add(id);
      rank += 1;
      const hit = fused.get(id) ?? { id, score: 0, ranks: {} };
      hit.score += 1 / (k + rank);
      hit.ranks[name] = rank;
      fused.set(id, hit);
    }
  }
  const bestRank = (hit: FusedHit) => Math.min(...Object.values(hit.ranks));
  // Ties: the book with the better single rank first, then by id, so pages are stable.
  return [...fused.values()].sort(
    (a, b) => b.score - a.score || bestRank(a) - bestRank(b) || (a.id < b.id ? -1 : 1),
  );
}
