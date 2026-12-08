/*
 * The pure half of the personal shelves, kept free of the database so every rule is
 * unit-tested.
 */

/** Newest view counts 1, the one before 0.85, and so on. */
export const VIEWED_DECAY = 0.85;
/**
 * Measured on the seeded catalog: real neighbours score 0.45–0.75 (The Hunger Games →
 * Catching Fire 0.71); around 0.40 the list turns random (→ Emma 0.40). See D10.
 */
export const MIN_SIMILARITY = 0.45;
export const INTEREST_BONUS = 0.15;
/** So one prolific author can't fill the shelf. */
export const MAX_PER_AUTHOR = 3;

const PRIOR_MEAN = 3.5;
const PRIOR_WEIGHT = 5;

export interface Edition {
  id: string;
  workId: string;
  language: string;
  stock: number;
  ratingAvg: number;
  ratingCount: number;
}

/** 5★ from one review doesn't beat 4.6★ from 80. */
export function bayesianRating({
  ratingAvg,
  ratingCount,
}: Pick<Edition, "ratingAvg" | "ratingCount">) {
  return (PRIOR_MEAN * PRIOR_WEIGHT + ratingAvg * ratingCount) / (PRIOR_WEIGHT + ratingCount);
}

/**
 * In stock first, then the reader's language, then better rated, then a stable id order.
 */
export function chooseEdition<E extends Edition>(
  editions: readonly E[],
  language: string | null,
): E | null {
  let best: E | null = null;
  for (const e of editions) {
    if (!best || compareEditions(e, best, language) < 0) best = e;
  }
  return best;
}

function compareEditions(a: Edition, b: Edition, language: string | null): number {
  return (
    Number(b.stock > 0) - Number(a.stock > 0) ||
    Number(b.language === language) - Number(a.language === language) ||
    bayesianRating(b) - bayesianRating(a) ||
    a.id.localeCompare(b.id)
  );
}

/** Ties go to the first seen. */
export function preferredLanguage(languages: readonly string[]): string | null {
  const counts = new Map<string, number>();
  for (const l of languages) counts.set(l, (counts.get(l) ?? 0) + 1);
  let best: string | null = null;
  for (const [l, n] of counts) if (best === null || n > counts.get(best)!) best = l;
  return best;
}

// Next in a series you own

export interface SeriesWork {
  workId: string;
  seriesId: string;
  position: number;
}

/**
 * The first work after the highest number owned. Skipped volumes aren't offered: owning a
 * later book says they read the earlier ones elsewhere.
 */
export function nextInSeries(
  ownedSeries: readonly { seriesId: string; maxPosition: number }[],
  works: readonly SeriesWork[],
  excludedWorks: ReadonlySet<string>,
): SeriesWork[] {
  const next: SeriesWork[] = [];
  for (const { seriesId, maxPosition } of ownedSeries) {
    const candidate = works
      .filter(
        (w) => w.seriesId === seriesId && w.position > maxPosition && !excludedWorks.has(w.workId),
      )
      .sort((a, b) => a.position - b.position)[0];
    if (candidate) next.push(candidate);
  }
  return next;
}

export function ownedSeries(
  owned: readonly { seriesId: string | null; position: number | null }[],
): { seriesId: string; maxPosition: number }[] {
  const max = new Map<string, number>();
  for (const { seriesId, position } of owned) {
    if (seriesId === null || position === null) continue;
    max.set(seriesId, Math.max(max.get(seriesId) ?? 0, position));
  }
  return [...max].map(([seriesId, maxPosition]) => ({ seriesId, maxPosition }));
}

// More by authors you bought

/**
 * +1 per book bought, plus (stars − 3) per rating, so a 1★ review outweighs a purchase.
 */
export function authorWeights(
  bought: readonly { authorIds: readonly string[] }[],
  rated: readonly { authorIds: readonly string[]; rating: number }[],
): Map<string, number> {
  const weights = new Map<string, number>();
  const add = (id: string, w: number) => weights.set(id, (weights.get(id) ?? 0) + w);
  for (const b of bought) for (const id of b.authorIds) add(id, 1);
  for (const r of rated) for (const id of r.authorIds) add(id, r.rating - 3);
  for (const [id, w] of weights) if (w <= 0) weights.delete(id);
  return weights;
}

export interface AuthorCandidate extends Edition {
  authorIds: readonly string[];
}

/**
 * Each work appears once, credited to its most liked author.
 */
export function rankByAuthors(
  candidates: readonly AuthorCandidate[],
  weights: ReadonlyMap<string, number>,
  language: string | null,
  limit: number,
): { edition: AuthorCandidate; authorId: string }[] {
  const ranked = byWork(candidates, language)
    .map((edition) => {
      const authorId = [...edition.authorIds]
        .filter((id) => weights.has(id))
        .sort((a, b) => weights.get(b)! - weights.get(a)! || a.localeCompare(b))[0];
      return authorId ? { edition, authorId, weight: weights.get(authorId)! } : null;
    })
    .filter((r) => r !== null)
    .sort(
      (a, b) =>
        b.weight - a.weight ||
        bayesianRating(b.edition) - bayesianRating(a.edition) ||
        a.edition.id.localeCompare(b.edition.id),
    );
  const perAuthor = new Map<string, number>();
  const picked: { edition: AuthorCandidate; authorId: string }[] = [];
  for (const { edition, authorId } of ranked) {
    const n = perAuthor.get(authorId) ?? 0;
    if (n >= MAX_PER_AUTHOR) continue;
    perAuthor.set(authorId, n + 1);
    picked.push({ edition, authorId });
    if (picked.length === limit) break;
  }
  return picked;
}

// Like what you viewed / picked for you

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

function finish<E extends Edition>(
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

function byWork<E extends Edition>(editions: readonly E[], language: string | null): E[] {
  const groups = new Map<string, E[]>();
  for (const e of editions) groups.set(e.workId, [...(groups.get(e.workId) ?? []), e]);
  return [...groups.values()].map((group) => chooseEdition(group, language)!);
}
