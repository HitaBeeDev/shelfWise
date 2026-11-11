/**
 * Ranking metrics for `pnpm search:eval` (CHECKLIST 12.4). Pure: a ranked list of ids and
 * graded labels in, a number out. Grades: 2 = clearly what was asked for, 1 = reasonable.
 * Only *reachable* relevant items count (those the query's hard constraints allow and
 * that are in stock): recall must not punish the search for obeying "under €12".
 */

export type Grades = Readonly<Record<string, number>>;

/** Share of the reachable relevant items found in the top k. Null when none are reachable. */
export function recallAtK(ranked: readonly string[], relevant: Grades, k = 10): number | null {
  const ids = Object.keys(relevant).filter((id) => (relevant[id] ?? 0) > 0);
  if (ids.length === 0) return null;
  const top = new Set(ranked.slice(0, k));
  return ids.filter((id) => top.has(id)).length / ids.length;
}

/** 1 / rank of the first relevant item within the top k; 0 when there is none. */
export function reciprocalRank(ranked: readonly string[], relevant: Grades, k = 10): number {
  const index = ranked.slice(0, k).findIndex((id) => (relevant[id] ?? 0) > 0);
  return index === -1 ? 0 : 1 / (index + 1);
}

/** Exponential gain: a grade-2 hit is worth three grade-1 hits at the same rank. */
const gain = (grade: number) => 2 ** grade - 1;
const discount = (index: number) => Math.log2(index + 2);

/** nDCG@k: graded, position-discounted, 1 = the best possible order. Null when nothing is reachable. */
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

/** Mean of the defined values; null when there are none. */
export function mean(values: readonly (number | null)[]): number | null {
  const defined = values.filter((v): v is number => v !== null);
  return defined.length === 0 ? null : defined.reduce((a, b) => a + b, 0) / defined.length;
}

/** Nearest-rank percentile (p in 0–100) of a sample; null for an empty sample. */
export function percentile(values: readonly number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1]!;
}
