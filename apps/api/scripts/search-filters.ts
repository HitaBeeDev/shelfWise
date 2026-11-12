/**
 * `pnpm search:filters` (CHECKLIST 12.4): do strict filters ever starve the results?
 *
 * For every query below, it runs the real hybrid ranking (Postgres, pgvector, the
 * embedding model; no cache, no SearchLog) and compares it with the ground truth: every
 * active, in-stock book that passes the same hard filters (`hardFilterSql`, the WHERE all
 * search queries share), counted per work since search shows one edition per work.
 *
 * A query passes when
 * - the first page holds min(matching works, page size) results, and
 * - if all matching editions fit in the vector half's candidate list (VECTOR_LIMIT), the
 *   results are exactly the matching works, none missing, none extra.
 *
 * Writes search-eval/filters.json, rewrites the block between
 * `<!-- search-filters:start/end -->` in docs/SEARCH.md and exits with code 1 if any
 * query fails. Plain Node against dist/, like search-eval.ts.
 */
import { readFileSync, writeFileSync } from "node:fs";

process.env.LOG_LEVEL ??= "warn";

/**
 * Strict queries in English and German, each with at least two hard constraints: text +
 * filters (vector, full-text and title lists), filters only (ranked by popularity) and
 * "by X" (resolved author).
 */
const QUERIES = [
  "Krimi unter 12 Euro auf Deutsch unter 300 Seiten",
  "ein spannender Krimi unter 12 Euro",
  "a thrilling crime novel under 12 euros",
  "a cozy mystery under €10 in English",
  "fantasy under 300 pages under €15",
  "Fantasy auf Deutsch unter 15 Euro",
  "a romance in German",
  "science fiction under 250 pages",
  "a dark thriller under €12 under 350 pages",
  "classics in English under €12",
  "historical fiction under 400 pages under €14",
  "a book about friendship in German under 200 pages",
  "a hardcover thriller under €25",
  "a thriller published after 2015 under €12",
  "a gripping novel in German under €20",
  "von Agatha Christie auf Deutsch",
  "by Stephen King under €12",
];

const fromDist = <T>(path: string) =>
  import(new URL(`../dist/${path}`, import.meta.url).href) as Promise<T>;

const { NestFactory } = await import("@nestjs/core");
const { DEFAULT_PAGE_SIZE } = await import("@shelfwise/shared");
const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { PrismaService } = await fromDist<typeof import("../src/prisma/prisma.service.ts")>(
  "prisma/prisma.service.js",
);
const { SearchService } = await fromDist<typeof import("../src/modules/search/search.service.ts")>(
  "modules/search/search.service.js",
);
const { hardFilterSql } = await fromDist<typeof import("../src/modules/search/hard-filters.ts")>(
  "modules/search/hard-filters.js",
);
const { VECTOR_LIMIT } = await fromDist<
  typeof import("../src/modules/search/vector-search.service.ts")
>("modules/search/vector-search.service.js");
const { EmbeddingService } = await fromDist<
  typeof import("../src/embeddings/embedding.service.ts")
>("embeddings/embedding.service.js");

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
const prisma = app.get(PrismaService);
const search = app.get(SearchService);
const embeddings = app.get(EmbeddingService);
await embeddings.warmUp();

interface Row {
  query: string;
  constraints: string[];
  matchingEditions: number;
  matchingWorks: number;
  returned: number;
  firstPage: number;
  expectedFirstPage: number;
  /** Matching works the search didn't return (only checked when all fit the limit). */
  missing: string[];
  /** Matching editions with no vector for the current model: invisible to the vector half. */
  withoutVector: number;
  exact: boolean;
  pass: boolean;
}

const rows: Row[] = [];
for (const query of QUERIES) {
  const { ranked, hard, ctx } = await search.rankForEval(query, "hybrid");
  const constraints = [
    ...Object.entries(hard)
      .filter(([, v]) => v !== undefined)
      .map(([k]) => k),
    ...(ctx.authorId ? ["author"] : []),
  ];
  if (constraints.length < 2) {
    throw new Error(`"${query}" is not strict: parsed as ${JSON.stringify(constraints)}`);
  }
  const truth = await prisma.$queryRaw<
    { id: string; workId: string; title: string; hasVector: boolean }[]
  >`
    SELECT p.id::text, p.work_id::text AS "workId", p.title,
           EXISTS (SELECT 1 FROM product_embeddings e
                   WHERE e.product_id = p.id AND e.model = ${embeddings.model}) AS "hasVector"
    FROM products p
    WHERE ${hardFilterSql(hard, ctx)}`;
  const matchingWorks = new Map(truth.map((t) => [t.workId, t.title]));
  const returnedWorks = new Set(ranked.map((r) => r.edition.workId));
  const extra = [...returnedWorks].filter((w) => !matchingWorks.has(w));
  if (extra.length > 0) throw new Error(`"${query}" returned works outside its filters`);

  const exact = truth.length <= VECTOR_LIMIT;
  const missing = exact
    ? [...matchingWorks].filter(([w]) => !returnedWorks.has(w)).map(([, title]) => title)
    : [];
  const firstPage = Math.min(ranked.length, DEFAULT_PAGE_SIZE);
  const expectedFirstPage = Math.min(matchingWorks.size, DEFAULT_PAGE_SIZE);
  rows.push({
    query,
    constraints,
    matchingEditions: truth.length,
    matchingWorks: matchingWorks.size,
    returned: ranked.length,
    firstPage,
    expectedFirstPage,
    missing,
    withoutVector: truth.filter((t) => !t.hasVector).length,
    exact,
    pass:
      firstPage === expectedFirstPage &&
      (!exact || (missing.length === 0 && ranked.length === matchingWorks.size)),
  });
}
const books = (await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM products`)[0]!
  .n;
await app.close();

const failed = rows.filter((r) => !r.pass);
console.log(
  `\nFiltered-search check: ${rows.length} strict queries, ${books} books, page size ${DEFAULT_PAGE_SIZE}`,
);
for (const r of rows) {
  console.log(
    `  ${r.pass ? "ok  " : "FAIL"} ${r.query.padEnd(52)} matching ${String(r.matchingWorks).padStart(3)} works (${r.matchingEditions} editions)  returned ${String(r.returned).padStart(3)}${r.exact ? "" : "  (over the limit: first page checked)"}`,
  );
  if (r.missing.length > 0) console.log(`       missing: ${r.missing.join("; ")}`);
  if (r.withoutVector > 0)
    console.log(`       ${r.withoutVector} matching editions have no vector`);
}

writeFileSync(
  new URL("../../../search-eval/filters.json", import.meta.url),
  `${JSON.stringify({ books, pageSize: DEFAULT_PAGE_SIZE, vectorLimit: VECTOR_LIMIT, rows }, null, 2)}\n`,
);

const START = "<!-- search-filters:start -->";
const END = "<!-- search-filters:end -->";
const block = [
  START,
  "",
  `Generated by \`pnpm search:filters\` on ${new Date().toISOString().slice(0, 10)}: ${rows.length} strict queries, ${books} books, page size ${DEFAULT_PAGE_SIZE}. **${rows.length - failed.length} / ${rows.length} pass.** Do not edit by hand.`,
  "",
  "| Query | Filters | Matching works (editions) | Returned | First page | |",
  "| --- | --- | --: | --: | --: | :-: |",
  ...rows.map(
    (r) =>
      `| ${r.query} | ${r.constraints.join(", ")} | ${r.matchingWorks} (${r.matchingEditions}) | ${r.returned}${r.exact ? "" : "¹"} | ${r.firstPage} / ${r.expectedFirstPage} | ${r.pass ? "✓" : "✗"} |`,
  ),
  "",
  `¹ More than ${VECTOR_LIMIT} matching editions: only the first page is checked, the vector half returns the ${VECTOR_LIMIT} nearest.`,
  "",
  END,
].join("\n");
const docUrl = new URL("../../../docs/SEARCH.md", import.meta.url);
const doc = readFileSync(docUrl, "utf8");
if (!doc.includes(START) || !doc.includes(END))
  throw new Error("docs/SEARCH.md lost its filtered-search markers");
writeFileSync(
  docUrl,
  doc.slice(0, doc.indexOf(START)) + block + doc.slice(doc.indexOf(END) + END.length),
);
console.log("\nWritten to search-eval/filters.json and docs/SEARCH.md");

if (failed.length > 0) {
  console.error(`\n${failed.length} strict queries came back short`);
  process.exitCode = 1;
}
