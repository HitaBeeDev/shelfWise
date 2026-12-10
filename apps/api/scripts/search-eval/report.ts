import { K, MODES } from "./evaluate.ts";
import type { EvalQuery } from "./labels.ts";
import type { EvalResults, EvalSummary } from "./summary.ts";
import { KIND_LABEL, VIOLATION_KINDS, type ViolationCounts } from "./violations.ts";

export const fmt = (n: number | null) => (n === null ? "  –  " : n.toFixed(3));

export interface EvalReport {
  queries: EvalQuery[];
  unreachable: number;
  checkedResults: number;
  statedBy: ViolationCounts;
  results: EvalResults;
  summary: EvalSummary;
}

export function printReport(r: EvalReport, verbose: boolean): void {
  const { queries, unreachable, summary } = r;
  console.log(
    `\nSearch eval: ${queries.length} queries (${queries.length - unreachable} with reachable relevant books), top ${K}\n`,
  );
  console.log("| Mode         | Recall@10 | MRR@10 | nDCG@10 | Constraint violations |");
  console.log("| ------------ | --------: | -----: | ------: | --------------------: |");
  for (const s of summary) {
    console.log(
      `| ${s.mode.padEnd(12)} | ${fmt(s.recallAt10).padStart(9)} | ${fmt(s.mrrAt10).padStart(6)} | ${fmt(s.ndcgAt10).padStart(7)} | ${String(s.violations).padStart(21)} |`,
    );
  }
  console.log(
    `\nConstraint violations: every shown edition of every ranked list (${r.checkedResults} hybrid results), against the labelled constraints`,
  );
  console.log(`  ${"".padEnd(46)}${MODES.map((m) => m.padStart(9)).join("")}   stated by`);
  for (const k of VIOLATION_KINDS) {
    console.log(
      `  ${KIND_LABEL[k].padEnd(46)}${summary.map((s) => String(s.violationsByKind[k]).padStart(9)).join("")}   ${r.statedBy[k]} queries`,
    );
  }
  for (const mode of MODES) {
    for (const res of r.results[mode]) {
      if (res.violating.length > 0)
        console.log(`  ✗ ${mode} ${res.id}: ${res.violating.join(", ")}`);
    }
  }
  if (!verbose) return;
  console.log("\nPer query (hybrid): recall@10 · MRR@10 · nDCG@10");
  for (const res of r.results.hybrid) {
    console.log(`  ${res.id.padEnd(30)} ${fmt(res.recall)} · ${fmt(res.rr)} · ${fmt(res.ndcg)}`);
  }
}
