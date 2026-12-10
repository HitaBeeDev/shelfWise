/*
 * The pure half of the personal shelves, kept free of the database so every rule is
 * unit-tested.
 */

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

/** One edition per work: the best by `chooseEdition`. */
export function byWork<E extends Edition>(editions: readonly E[], language: string | null): E[] {
  const groups = new Map<string, E[]>();
  for (const e of editions) groups.set(e.workId, [...(groups.get(e.workId) ?? []), e]);
  return [...groups.values()].map((group) => chooseEdition(group, language)!);
}
