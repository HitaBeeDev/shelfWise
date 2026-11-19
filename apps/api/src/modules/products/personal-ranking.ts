/*
 * ★ The pure half of the personal shelves (CHECKLIST 25.2): signals in, ranked works
 * out. No database here, so every rule is unit-tested (personal-ranking.spec.ts); the service
 * only loads rows and hands them over.
 */

/** How much each recently opened book counts: newest 1, the one before 0.85, … */
export const VIEWED_DECAY = 0.85;
/**
 * Cosine similarity a book needs to a viewed or liked book to be called "like it".
 * Measured on the seeded catalog (multilingual MiniLM): a book's real neighbours score
 * 0.45–0.75 (The Hunger Games → Catching Fire 0.71, The Long Walk 0.50); around 0.40
 * the list turns random (The Hunger Games → Emma 0.40). docs/DECISIONS.md D10.
 */
export const MIN_SIMILARITY = 0.45;
/** "Picked for you": the bonus for a book in a genre the reader chose in Settings. */
export const INTEREST_BONUS = 0.15;
/** Books by one author on "More by authors you bought", so one prolific author can't fill it. */
export const MAX_PER_AUTHOR = 3;

/** Prior for the Bayesian rating: a book with few ratings is pulled towards 3.5 stars. */
const PRIOR_MEAN = 3.5;
const PRIOR_WEIGHT = 5;

/** One edition the shelves may show, with what picking among editions needs. */
export interface Edition {
  id: string;
  workId: string;
  language: string;
  stock: number;
  ratingAvg: number;
  ratingCount: number;
}

/** Average rating with a prior, 1–5: 5★ from one review doesn't beat 4.6★ from 80. */
export function bayesianRating({
  ratingAvg,
  ratingCount,
}: Pick<Edition, "ratingAvg" | "ratingCount">) {
  return (PRIOR_MEAN * PRIOR_WEIGHT + ratingAvg * ratingCount) / (PRIOR_WEIGHT + ratingCount);
}

/**
 * The edition of a work to show: in stock first, then the reader's language, then the
 * better rated, then a stable id order. Null when there is none.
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

/** The language most of these books are in (ties: the first seen), or null for none. */
export function preferredLanguage(languages: readonly string[]): string | null {
  const counts = new Map<string, number>();
  for (const l of languages) counts.set(l, (counts.get(l) ?? 0) + 1);
  let best: string | null = null;
  for (const [l, n] of counts) if (best === null || n > counts.get(best)!) best = l;
  return best;
}

/* ── Next in a series you own ─────────────────────────────────────────────── */

export interface SeriesWork {
  workId: string;
  seriesId: string;
  position: number;
}

/**
 * For each series the reader bought from, the first work after the highest number they
 * own that the shop has. Books they skipped (own 1 and 4, not 2) are not offered: owning
 * a later book says they read the earlier ones elsewhere. Order follows `ownedSeries`
 * (most recently bought first).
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

/** Highest number owned per series, in the order the series were first seen. */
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

/* ── More by authors you bought ───────────────────────────────────────────── */

/**
 * How much the reader likes each author: +1 per book of theirs bought, plus (stars − 3)
 * per rating, so a 1★ review outweighs a purchase. Authors at 0 or below are dropped.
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
 * Works by liked authors, best author first, then the better rated book; at most
 * `MAX_PER_AUTHOR` per author. Each work once (its chosen edition), credited to its most
 * liked author.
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

/* ── Like what you viewed / picked for you ────────────────────────────────── */

/** One candidate edition's similarity to one anchor (a viewed, bought or rated book). */
export interface SimilarityRow extends Edition {
  genreId: string;
  genreParentId: string | null;
  anchorId: string;
  similarity: number;
}

export interface Anchor {
  id: string;
  title: string;
  /** Viewed: recency. Taste: + for liked, − for disliked. */
  weight: number;
}

export interface Ranked<E> {
  edition: E;
  score: number;
  /** The anchor that explains the pick best, or null when an interest does. */
  anchor: Anchor | null;
  /** The reader's chosen genre that matched, if any. */
  interestGenreId: string | null;
}

/**
 * "Because you viewed …": a work scores its best recency-weighted match to one viewed
 * book (one strong likeness beats several weak ones). Below `MIN_SIMILARITY` it's left out.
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
 * "Picked for you": a work's weighted mean similarity to everything the reader bought or
 * rated (dislikes pull it down), plus `INTEREST_BONUS` when its genre, or the genre's
 * parent, is one they chose. It needs one liked book it is genuinely like
 * (`MIN_SIMILARITY`) or a chosen genre; with no liked books at all, the chosen genres'
 * best rated books stand in (`rankByInterests`).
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

  // Editions of one work have near-identical vectors: per work and anchor, keep the
  // closest edition's similarity, so a work with three editions doesn't count thrice.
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

/** No liked books yet: the chosen genres' best rated books. */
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

/** Best score first; each work shown as its chosen edition. */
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

/** One chosen edition per work. */
function byWork<E extends Edition>(editions: readonly E[], language: string | null): E[] {
  const groups = new Map<string, E[]>();
  for (const e of editions) groups.set(e.workId, [...(groups.get(e.workId) ?? []), e]);
  return [...groups.values()].map((group) => chooseEdition(group, language)!);
}
