/**
 * `pnpm search:eval`: runs every labelled query in
 * search-eval/queries.json through the real search (Postgres, pgvector, the embedding
 * model) in three modes, keyword-only, vector-only and hybrid, and prints Recall@10,
 * MRR@10 and nDCG@10 for each. Writes search-eval/results.json.
 *
 *   pnpm search:eval                       # builds the API first, then runs this
 *   pnpm --filter @shelfwise/api search:eval -- --verbose   # per-query numbers too
 *
 * Plain Node (type stripping) against the compiled API in dist/, like measure-memory.ts.
 * Needs the seeded local database (`pnpm db:setup`, `pnpm --filter @shelfwise/api
 * db:seed`) and Redis. Bypasses the search cache and SearchLog.
 *
 * "Reachable" relevant works are those that satisfy the query's labelled `expect`
 * constraints and are active and in stock; recall only counts those, so obeying
 * "under €12" is never punished. Parser mistakes still are: reachability comes from the
 * labels, not from what the parser understood.
 */
import { loadCatalog } from "./search-eval/catalog.ts";
import { evaluate, K, MODES } from "./search-eval/evaluate.ts";
import { type EvalQuery, labelledAuthor, reachableRelevant } from "./search-eval/labels.ts";
import { fmt, printReport } from "./search-eval/report.ts";
import { writeReportDoc } from "./search-eval/report-doc.ts";
import {
  byQueryKind,
  type EvalResults,
  gateFailures,
  summarize,
  weakestHybrid,
} from "./search-eval/summary.ts";
import { countStated, noViolations } from "./search-eval/violations.ts";
import { bootEvalApp } from "./support/eval-app.ts";
import { readEvalLabels, writeEvalResults } from "./support/generated-output.ts";

const verbose = process.argv.includes("--verbose");
const { queries } = readEvalLabels<{ queries: EvalQuery[] }>("queries.json");

const { app, prisma, ranker } = await bootEvalApp();
const catalog = await loadCatalog(prisma);

const results: EvalResults = { keyword: [], vector: [], hybrid: [] };
let unreachable = 0;
/** Results checked in hybrid, and how many queries state each kind of constraint. */
let checkedResults = 0;
const statedBy = noViolations();

for (const q of queries) {
  const authorId = await labelledAuthor(prisma, q);
  const reachable = await reachableRelevant(prisma, q, authorId);
  countStated(statedBy, q, authorId);
  if (Object.keys(reachable).length === 0) unreachable += 1;
  for (const mode of MODES) {
    const { row, checked } = await evaluate(ranker, catalog, q, mode, { authorId, reachable });
    if (mode === "hybrid") checkedResults += checked;
    results[mode].push(row);
  }
}

const summary = summarize(results);
const report = { queries, unreachable, checkedResults, statedBy, results, summary };
printReport(report, verbose);

const byKind = byQueryKind(queries, results);
const weakest = weakestHybrid(queries, results);
writeEvalResults("results.json", {
  k: K,
  queries: queries.length,
  summary,
  byKind,
  perQuery: results,
});
console.log("\nWritten to search-eval/results.json");
writeReportDoc(report, byKind, weakest);
console.log("Updated docs/SEARCH.md");

const failures = gateFailures(summary, fmt);
await app.close();
if (failures.length > 0) {
  console.error(`\n✗ Search design gate failed:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log(
  "\n✓ Hybrid beats keyword-only and vector-only on Recall@10, MRR@10 and nDCG@10; 0 violations.",
);
