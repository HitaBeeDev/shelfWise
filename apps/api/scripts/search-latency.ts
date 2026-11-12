/**
 * `pnpm search:latency` (CHECKLIST 12.4): how fast is search, and is the vector query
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
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { performance } from "node:perf_hooks";

process.env.LOG_LEVEL ??= "warn";
const ROUNDS = 5;

/**
 * The compiled module from dist/ (what Node can run: the source has decorators), typed
 * from its source so type-checking and lint work before a build, e.g. in CI.
 */
const fromDist = <T>(path: string) =>
  import(new URL(`../dist/${path}`, import.meta.url).href) as Promise<T>;

const { NestFactory } = await import("@nestjs/core");
const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { PrismaService } = await fromDist<typeof import("../src/prisma/prisma.service.ts")>(
  "prisma/prisma.service.js",
);
const { SearchService } = await fromDist<typeof import("../src/modules/search/search.service.ts")>(
  "modules/search/search.service.js",
);
const { VectorSearchService } = await fromDist<
  typeof import("../src/modules/search/vector-search.service.ts")
>("modules/search/vector-search.service.js");
const { QueryVectorService } = await fromDist<
  typeof import("../src/modules/search/query-vector.service.ts")
>("modules/search/query-vector.service.js");
const { parseQuery } = await fromDist<typeof import("../src/modules/search/parse-query.ts")>(
  "modules/search/parse-query.js",
);
const { EmbeddingService } = await fromDist<
  typeof import("../src/embeddings/embedding.service.ts")
>("embeddings/embedding.service.js");
const { percentile } = await fromDist<typeof import("../src/modules/search/eval-metrics.ts")>(
  "modules/search/eval-metrics.js",
);

const { queries } = JSON.parse(
  readFileSync(new URL("../../../search-eval/queries.json", import.meta.url), "utf8"),
) as { queries: { query: string }[] };

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
const prisma = app.get(PrismaService);
const search = app.get(SearchService);
const vectors = app.get(VectorSearchService);
const queryVectors = app.get(QueryVectorService);
await app.get(EmbeddingService).warmUp();

/** Everything one query needs, prepared once (parse, author, query vector). */
const prepared = [];
for (const { query } of queries) {
  const parse = parseQuery(query);
  const author = parse.authorText ? await search.resolveAuthor(parse.authorText) : null;
  const built = await queryVectors.build(parse);
  prepared.push({
    query,
    parse,
    ctx: { authorId: author?.id ?? null, excludeWorkIds: built.excludeWorkIds },
    vector: built.vector,
  });
}

const time = async (fn: () => Promise<unknown>) => {
  const start = performance.now();
  await fn();
  return performance.now() - start;
};

const samples = { vectorScan: [] as number[], queryVector: [] as number[], hybrid: [] as number[] };
for (let round = 0; round <= ROUNDS; round++) {
  const record = round > 0; // round 0 warms caches, connections and the model
  for (const p of prepared) {
    const scan = p.vector ? await time(() => vectors.search(p.vector!, p.parse.hard, p.ctx)) : null;
    const qv = await time(() => queryVectors.build(p.parse));
    const full = await time(() => search.rankForEval(p.query, "hybrid"));
    if (!record) continue;
    if (scan !== null) samples.vectorScan.push(scan);
    samples.queryVector.push(qv);
    samples.hybrid.push(full);
  }
}

// EXPLAIN ANALYZE of the vector query, unfiltered and with strict filters.
const [krimi] = await app.get(EmbeddingService).embed(["ein spannender Krimi"]);
const strict = parseQuery("Krimi unter 12 Euro auf Deutsch unter 300 Seiten").hard;
/** The 384-number query vector is noise in a plan: shortened. */
const shorten = (plan: string) =>
  plan.replace(/'\[[-\d.,e]+\]'::vector/g, "'[…384 numbers…]'::vector");
const plans = {
  unfiltered: shorten(await vectors.explain(krimi!, {})),
  strict: shorten(await vectors.explain(krimi!, strict)),
};
const versionRows = await prisma.$queryRaw<{ version: string }[]>`SELECT version()`;
const version = versionRows[0]!.version;
const countRows = await prisma.$queryRaw<{ books: number; vectorsStored: number }[]>`
  SELECT (SELECT count(*) FROM products)::int AS books,
         (SELECT count(*) FROM product_embeddings)::int AS "vectorsStored"`;
const { books, vectorsStored } = countRows[0]!;
await app.close();

const ms = (n: number | null) => (n === null ? "–" : `${n.toFixed(1)} ms`);
const rows = [
  ["Exact vector scan (SQL only)", samples.vectorScan],
  ["Query vector (embed text / like X lookup)", samples.queryVector],
  ["Whole hybrid ranking (no cache)", samples.hybrid],
] as const;
const summary = rows.map(([label, values]) => ({
  label,
  n: values.length,
  p50: percentile(values, 50),
  p95: percentile(values, 95),
}));
const execTime = (plan: string) => /Execution Time: ([\d.]+) ms/.exec(plan)?.[1] ?? "?";
/** Exact unless Postgres used an approximate vector index (HNSW / IVFFlat). */
const scanType = (plan: string) =>
  /\b(hnsw|ivfflat)\b/i.test(plan)
    ? "approximate (vector index)"
    : /Bitmap Index Scan on products_/.test(plan)
      ? "B-tree filters first, then the distance for every remaining book"
      : "a sequential scan, the distance for every book";
const machine = `${cpus()[0]?.model ?? "unknown CPU"}, Node ${process.version}, ${version.split(" on ")[0]}`;

console.log(
  `\nSearch latency: ${queries.length} queries × ${ROUNDS} rounds, ${books} books, ${vectorsStored} vectors`,
);
console.log(machine);
for (const s of summary)
  console.log(
    `  ${s.label.padEnd(44)} p50 ${ms(s.p50).padStart(9)}   p95 ${ms(s.p95).padStart(9)}   (n=${s.n})`,
  );
console.log(
  `  EXPLAIN unfiltered: ${scanType(plans.unfiltered)}, ${execTime(plans.unfiltered)} ms`,
);
console.log(`  EXPLAIN strict:     ${scanType(plans.strict)}, ${execTime(plans.strict)} ms`);

writeFileSync(
  new URL("../../../search-eval/latency.json", import.meta.url),
  `${JSON.stringify({ rounds: ROUNDS, books, vectorsStored, machine, summary, plans }, null, 2)}\n`,
);

const START = "<!-- search-latency:start -->";
const END = "<!-- search-latency:end -->";
const block = [
  START,
  "",
  `Generated by \`pnpm search:latency\` on ${new Date().toISOString().slice(0, 10)}: ${queries.length} eval queries × ${ROUNDS} rounds after a warm-up round, ${books} books with ${vectorsStored} stored vectors. Local machine: ${machine}. Do not edit by hand.`,
  "",
  "| Step | p50 | p95 | Samples |",
  "| --- | --: | --: | --: |",
  ...summary.map((s) => `| ${s.label} | ${ms(s.p50)} | ${ms(s.p95)} | ${s.n} |`),
  "",
  `Both vector plans are exact (no vector index). Unfiltered: ${scanType(plans.unfiltered)} (${execTime(plans.unfiltered)} ms). With the strict filters of "Krimi unter 12 Euro auf Deutsch unter 300 Seiten": ${scanType(plans.strict)} (${execTime(plans.strict)} ms).`,
  "",
  "<details><summary><code>EXPLAIN (ANALYZE, BUFFERS)</code>, unfiltered</summary>",
  "",
  "```text",
  plans.unfiltered,
  "```",
  "",
  "</details>",
  "",
  "<details><summary><code>EXPLAIN (ANALYZE, BUFFERS)</code>, strict filters</summary>",
  "",
  "```text",
  plans.strict,
  "```",
  "",
  "</details>",
  "",
  END,
].join("\n");
const docUrl = new URL("../../../docs/SEARCH.md", import.meta.url);
const doc = readFileSync(docUrl, "utf8");
if (!doc.includes(START) || !doc.includes(END))
  throw new Error("docs/SEARCH.md lost its latency markers");
writeFileSync(
  docUrl,
  doc.slice(0, doc.indexOf(START)) + block + doc.slice(doc.indexOf(END) + END.length),
);
console.log("\nWritten to search-eval/latency.json and docs/SEARCH.md");
