import { chooseEdition, type Edition } from "./edition-choice.js";

/** Newest view counts 1, the one before 0.85, and so on. */
export const VIEWED_DECAY = 0.85;
/**
 * Measured on the seeded catalog: real neighbours score 0.45–0.75 (The Hunger Games →
 * Catching Fire 0.71); around 0.40 the list turns random (→ Emma 0.40). See D10.
 */
export const MIN_SIMILARITY = 0.45;

export interface SimilarityRow extends Edition {
  genreId: string;
  genreParentId: string | null;
  anchorId: string;
  similarity: number;
}

export interface Anchor {
  id: string;
  title: string;
  /** Recency for views; positive or negative for taste. */
  weight: number;
}

export interface Ranked<E> {
  edition: E;
  score: number;
  /** Null when an interest explains the pick. */
  anchor: Anchor | null;
  interestGenreId: string | null;
}

/**
 * Scores the best single recency-weighted match: one strong likeness beats several weak
 * ones.
 */
export function rankByViewed(
  rows: readonly SimilarityRow[],
  anchors: readonly Anchor[],
  language: string | null,
  limit: number,
): Ranked<SimilarityRow>[] {
  const byId = new Map(anchors.map((a) => [a.id, a]));
  const best = new Map<string, { score: number; anchor: Anchor }>();
  for (const row of rows) {
    const anchor = byId.get(row.anchorId);
    if (!anchor || row.similarity < MIN_SIMILARITY) continue;
    const score = row.similarity * anchor.weight;
    const current = best.get(row.workId);
    if (!current || score > current.score) best.set(row.workId, { score, anchor });
  }
  return finish(rows, best, language, limit);
}

/** The best edition of each scored work, highest score first. */
export function finish<E extends Edition>(
  rows: readonly E[],
  best: ReadonlyMap<
    string,
    { score: number; anchor: Anchor | null; interestGenreId?: string | null }
  >,
  language: string | null,
  limit: number,
): Ranked<E>[] {
  const editions = new Map<string, E[]>();
  for (const row of rows) {
    if (!best.has(row.workId)) continue;
    const list = editions.get(row.workId) ?? [];
    if (!list.some((e) => e.id === row.id)) list.push(row);
    editions.set(row.workId, list);
  }
  return [...best]
    .map(([workId, { score, anchor, interestGenreId }]) => ({
      edition: chooseEdition(editions.get(workId)!, language)!,
      score,
      anchor,
      interestGenreId: interestGenreId ?? null,
    }))
    .sort((a, b) => b.score - a.score || a.edition.id.localeCompare(b.edition.id))
    .slice(0, limit);
}
