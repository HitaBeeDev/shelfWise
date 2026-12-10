import { bayesianRating, byWork, type Edition } from "./edition-choice.js";

/** So one prolific author can't fill the shelf. */
export const MAX_PER_AUTHOR = 3;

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
