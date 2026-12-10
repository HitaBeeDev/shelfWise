import { bayesianRating, byWork, type Edition } from "./edition-choice.js";
import {
  type Anchor,
  finish,
  MIN_SIMILARITY,
  type Ranked,
  type SimilarityRow,
} from "./similarity-ranking.js";

export const INTEREST_BONUS = 0.15;

/**
 * Weighted mean similarity to everything bought or rated, plus a bonus for chosen genres.
 * A work needs one genuinely similar liked book or a chosen genre to qualify.
 */
export function rankByTaste(
  rows: readonly SimilarityRow[],
  anchors: readonly Anchor[],
  interests: ReadonlySet<string>,
  language: string | null,
  limit: number,
): Ranked<SimilarityRow>[] {
  const byId = new Map(anchors.map((a) => [a.id, a]));
  const totalWeight = anchors.reduce((sum, a) => sum + Math.abs(a.weight), 0);
  if (totalWeight === 0) return [];

  // Editions have near-identical vectors, so keep only the closest per work and anchor,
  // or a work with three editions would count thrice.
  const sims = new Map<string, Map<string, number>>();
  const sample = new Map<string, SimilarityRow>();
  for (const row of rows) {
    if (!byId.has(row.anchorId)) continue;
    const perAnchor = sims.get(row.workId) ?? new Map<string, number>();
    perAnchor.set(row.anchorId, Math.max(perAnchor.get(row.anchorId) ?? -1, row.similarity));
    sims.set(row.workId, perAnchor);
    if (!sample.has(row.workId)) sample.set(row.workId, row);
  }

  const best = new Map<
    string,
    { score: number; anchor: Anchor | null; interestGenreId: string | null }
  >();
  for (const [workId, perAnchor] of sims) {
    let sum = 0;
    let anchor: Anchor | null = null;
    let strongest = MIN_SIMILARITY;
    for (const [anchorId, similarity] of perAnchor) {
      const a = byId.get(anchorId)!;
      sum += a.weight * similarity;
      if (a.weight > 0 && similarity >= strongest) {
        strongest = similarity;
        anchor = a;
      }
    }
    const interestGenreId = matchedInterest(sample.get(workId)!, interests);
    if (!anchor && !interestGenreId) continue;
    best.set(workId, {
      score: sum / totalWeight + (interestGenreId ? INTEREST_BONUS : 0),
      anchor,
      interestGenreId,
    });
  }
  return finish(rows, best, language, limit);
}

export function rankByInterests<
  E extends Edition & { genreId: string; genreParentId: string | null },
>(
  candidates: readonly E[],
  interests: ReadonlySet<string>,
  language: string | null,
  limit: number,
): Ranked<E>[] {
  return byWork(candidates, language)
    .map((edition) => ({ edition, interestGenreId: matchedInterest(edition, interests) }))
    .filter((r) => r.interestGenreId !== null)
    .map((r) => ({ ...r, score: bayesianRating(r.edition), anchor: null }))
    .sort((a, b) => b.score - a.score || a.edition.id.localeCompare(b.edition.id))
    .slice(0, limit);
}

function matchedInterest(
  row: { genreId: string; genreParentId: string | null },
  interests: ReadonlySet<string>,
): string | null {
  if (interests.has(row.genreId)) return row.genreId;
  if (row.genreParentId && interests.has(row.genreParentId)) return row.genreParentId;
  return null;
}
