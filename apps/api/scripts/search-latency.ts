/**
 * `pnpm search:latency`: how fast is search, and is the vector query
 * really an exact scan? Over every query in search-eval/queries.json, after a warm-up
 * round, it times (ROUNDS runs each):
 *
 * - the exact vector scan alone (the SQL `VectorSearchService.search()` runs),
 * - building the query vector (embedding the text, or the "like X" lookup),
 * - the whole hybrid ranking (parse → author → vector → three lists → fusion → rerank →
 *   guard), without cache or SearchLog,
 *
 * and captures `EXPLAIN (ANALYZE, BUFFERS)` of the vector query with and without strict
 * filters. Prints p50 / p95, writes search-eval/latency.json and rewrites the block
 * between `<!-- search-latency:start/end -->` in docs/SEARCH.md.
 *
 * Plain Node against dist/, like search-eval.ts. Local numbers: the machine, Postgres
 * version and catalog size are printed with them.
 */
import { cpus } from "node:os";

import { vectorPlans } from "./search-latency/plans.ts";
import { reportLatency } from "./search-latency/report.ts";
import { sampleLatency } from "./search-latency/timings.ts";
import { bootEvalApp, fromDist, warmUpEmbeddings } from "./support/eval-app.ts";
import { readEvalLabels } from "./support/generated-output.ts";

const ROUNDS = 5;

const { percentile } = await fromDist<typeof import("../src/modules/search/eval-metrics.ts")>(
  "modules/search/eval-metrics.js",
);
const { queries } = readEvalLabels<{ queries: { query: string }[] }>("queries.json");

const { app, prisma, ranker } = await bootEvalApp();
const embeddings = await warmUpEmbeddings(app);

const samples = await sampleLatency(app, ranker, queries, ROUNDS);
const plans = await vectorPlans(app, embeddings);
const versionRows = await prisma.$queryRaw<{ version: string }[]>`SELECT version()`;
const version = versionRows[0]!.version;
const countRows = await prisma.$queryRaw<{ books: number; vectorsStored: number }[]>`
  SELECT (SELECT count(*) FROM products)::int AS books,
         (SELECT count(*) FROM product_embeddings)::int AS "vectorsStored"`;
const { books, vectorsStored } = countRows[0]!;
await app.close();

const steps = [
  ["Exact vector scan (SQL only)", samples.vectorScan],
  ["Query vector (embed text / like X lookup)", samples.queryVector],
  ["Whole hybrid ranking (no cache)", samples.hybrid],
] as const;
reportLatency({
  queries: queries.length,
  rounds: ROUNDS,
  books,
  vectorsStored,
  machine: `${cpus()[0]?.model ?? "unknown CPU"}, Node ${process.version}, ${version.split(" on ")[0]}`,
  summary: steps.map(([label, values]) => ({
    label,
    n: values.length,
    p50: percentile(values, 50),
    p95: percentile(values, 95),
  })),
  plans,
});
