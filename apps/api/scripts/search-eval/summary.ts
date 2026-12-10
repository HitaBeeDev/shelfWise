import type { SearchMode } from "../../src/modules/search/candidate-lists.service.ts";
import { fromDist } from "../support/eval-app.ts";
import { type EvalRow, MODES } from "./evaluate.ts";
import type { EvalQuery } from "./labels.ts";
import { totalViolations, VIOLATION_KINDS, type ViolationCounts } from "./violations.ts";

const { mean } = await fromDist<typeof import("../../src/modules/search/eval-metrics.ts")>(
  "modules/search/eval-metrics.js",
);

export type EvalResults = Record<SearchMode, EvalRow[]>;

export function summarize(results: EvalResults) {
  return MODES.map((mode) => {
    const rows = results[mode];
    const violationsByKind = Object.fromEntries(
      VIOLATION_KINDS.map((k) => [k, rows.reduce((sum, r) => sum + r.violations[k], 0)]),
    ) as ViolationCounts;
    return {
      mode,
      recallAt10: mean(rows.map((r) => r.recall)),
      mrrAt10: mean(rows.map((r) => r.rr)),
      ndcgAt10: mean(rows.map((r) => r.ndcg)),
      violationsByKind,
      violations: totalViolations(violationsByKind),
    };
  });
}

export type EvalSummary = ReturnType<typeof summarize>;

/** nDCG@10 per query type; a query can have several types. */
export function byQueryKind(queries: EvalQuery[], results: EvalResults) {
  const kinds = [...new Set(queries.flatMap((q) => q.kinds))].sort();
  return kinds.map((kind) => {
    const ids = new Set(queries.filter((q) => q.kinds.includes(kind)).map((q) => q.id));
    const pick = (mode: SearchMode) => results[mode].filter((r) => ids.has(r.id));
    return {
      kind,
      queries: ids.size,
      ...Object.fromEntries(MODES.map((mode) => [mode, mean(pick(mode).map((r) => r.ndcg))])),
    } as { kind: string; queries: number } & Record<SearchMode, number | null>;
  });
}

/** The hybrid queries with the lowest nDCG@10, with the label's note on why. */
export function weakestHybrid(queries: EvalQuery[], results: EvalResults) {
  return results.hybrid
    .filter((r) => r.recall !== null)
    .sort((a, b) => (a.ndcg ?? 0) - (b.ndcg ?? 0))
    .slice(0, 6)
    .map((r) => {
      const q = queries.find((x) => x.id === r.id)!;
      return { ...r, query: q.query, note: q.note ?? "" };
    });
}

/** The design gate: hybrid must beat both baselines on every metric. */
export function gateFailures(summary: EvalSummary, fmt: (n: number | null) => string) {
  const [keyword, vector, hybrid] = MODES.map((mode) => summary.find((s) => s.mode === mode)!);
  const metrics = ["recallAt10", "mrrAt10", "ndcgAt10"] as const;
  const losses = metrics.flatMap((m) =>
    [keyword!, vector!]
      .filter((base) => (hybrid![m] ?? 0) <= (base[m] ?? 0))
      .map((base) => `${m}: hybrid ${fmt(hybrid![m])} ≤ ${base.mode} ${fmt(base[m])}`),
  );
  const violations = summary.reduce((sum, s) => sum + s.violations, 0);
  return [...losses, ...(violations ? [`${violations} constraint violations`] : [])];
}
