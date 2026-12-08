/**
 * Grades: 2 = clearly what was asked for, 1 = reasonable. Only items the query's hard
 * constraints allow count, so recall doesn't punish the search for obeying "under €12".
 */

export type Grades = Readonly<Record<string, number>>;

/** Null when nothing relevant is reachable. */
export function recallAtK(ranked: readonly string[], relevant: Grades, k = 10): number | null {
  const ids = Object.keys(relevant).filter((id) => (relevant[id] ?? 0) > 0);
  if (ids.length === 0) return null;
  const top = new Set(ranked.slice(0, k));
  return ids.filter((id) => top.has(id)).length / ids.length;
}

export function reciprocalRank(ranked: readonly string[], relevant: Grades, k = 10): number {
  const index = ranked.slice(0, k).findIndex((id) => (relevant[id] ?? 0) > 0);
  return index === -1 ? 0 : 1 / (index + 1);
}

/** A grade-2 hit is worth three grade-1 hits at the same rank. */
const gain = (grade: number) => 2 ** grade - 1;
const discount = (index: number) => Math.log2(index + 2);

/** Null when nothing relevant is reachable. */
export function ndcgAtK(ranked: readonly string[], relevant: Grades, k = 10): number | null {
  const ideal = Object.values(relevant)
    .filter((g) => g > 0)
    .sort((a, b) => b - a)
    .slice(0, k)
    .reduce((sum, g, i) => sum + gain(g) / discount(i), 0);
  if (ideal === 0) return null;
  const actual = ranked
    .slice(0, k)
    .reduce((sum, id, i) => sum + gain(relevant[id] ?? 0) / discount(i), 0);
  return actual / ideal;
}

export function mean(values: readonly (number | null)[]): number | null {
  const defined = values.filter((v): v is number => v !== null);
  return defined.length === 0 ? null : defined.reduce((a, b) => a + b, 0) / defined.length;
}

/** Nearest-rank; `p` is 0–100. */
export function percentile(values: readonly number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1]!;
}
