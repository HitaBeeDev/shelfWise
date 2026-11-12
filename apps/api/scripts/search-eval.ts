/**
 * `pnpm search:eval` (CHECKLIST 12.4): runs every labelled query in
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
import { readFileSync, writeFileSync } from "node:fs";

const verbose = process.argv.includes("--verbose");
process.env.LOG_LEVEL ??= "warn";

const { NestFactory } = await import("@nestjs/core");
/**
 * The compiled module from dist/ (what Node can run: the source has decorators), typed
 * from its source so type-checking and lint work before a build, e.g. in CI.
 */
const fromDist = <T>(path: string) =>
  import(new URL(`../dist/${path}`, import.meta.url).href) as Promise<T>;

const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { PrismaService } = await fromDist<typeof import("../src/prisma/prisma.service.ts")>(
  "prisma/prisma.service.js",
);
const { SearchService } = await fromDist<typeof import("../src/modules/search/search.service.ts")>(
  "modules/search/search.service.js",
);
const { hardFilterSql, hardViolations } = await fromDist<
  typeof import("../src/modules/search/hard-filters.ts")
>("modules/search/hard-filters.js");
const { mean, ndcgAtK, recallAtK, reciprocalRank } = await fromDist<
  typeof import("../src/modules/search/eval-metrics.ts")
>("modules/search/eval-metrics.js");

type Mode = "keyword" | "vector" | "hybrid";
const MODES: Mode[] = ["keyword", "vector", "hybrid"];
const K = 10;

interface EvalQuery {
  id: string;
  query: string;
  lang: string;
  kinds: string[];
  expect: {
    priceMinCents?: number;
    priceMaxCents?: number;
    pagesMax?: number;
    language?: "en" | "de";
    publishedYearMin?: number;
    publishedYearMax?: number;
    genre?: string;
    author?: string;
  };
  relevant: Record<string, number>;
  exclude?: string[];
  note?: string;
}

const evalFile = new URL("../../../search-eval/queries.json", import.meta.url);
const { queries } = JSON.parse(readFileSync(evalFile, "utf8")) as { queries: EvalQuery[] };

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
const prisma = app.get(PrismaService);
const search = app.get(SearchService);

// Edition id → Open Library work key, for comparing results with the labels.
const editions = await prisma.$queryRaw<{ id: string; key: string }[]>`
  SELECT p.id::text, w.open_library_key AS key FROM products p JOIN works w ON w.id = p.work_id`;
const workKeyOf = new Map(editions.map((e) => [e.id, e.key]));

// Every edition as the hard filters see it, to check each shown result (not its work).
const filterable = await prisma.product.findMany({
  select: {
    id: true,
    isActive: true,
    stock: true,
    priceCents: true,
    pages: true,
    language: true,
    publishedYear: true,
    format: true,
    workId: true,
    genre: { select: { slug: true, parent: { select: { slug: true } } } },
    authors: { select: { authorId: true } },
  },
});
const bookOf = new Map(
  filterable.map((row) => [
    row.id,
    {
      ...row,
      genreSlugs: [row.genre.slug, ...(row.genre.parent ? [row.genre.parent.slug] : [])],
      authorIds: row.authors.map((a) => a.authorId),
    },
  ]),
);

/**
 * Violation kinds as the checklist names them (CHECKLIST 12.4): every shown edition in a
 * query's **whole** ranked list is checked against the query's *labelled* constraints.
 */
const VIOLATION_KINDS = ["price", "pages", "language", "author", "stock", "other"] as const;
type ViolationKind = (typeof VIOLATION_KINDS)[number];
const KIND_LABEL: Record<ViolationKind, string> = {
  price: "Over budget",
  pages: "Over the page limit",
  language: "Wrong language",
  author: "Wrong author",
  stock: "Out of stock or inactive",
  other: "Other (year, format, genre, the like-X book)",
};
const kindOf = (v: string): ViolationKind =>
  v === "price" || v === "pages" || v === "language" || v === "author"
    ? v
    : v === "out-of-stock" || v === "inactive"
      ? "stock"
      : "other";
const noViolations = () =>
  Object.fromEntries(VIOLATION_KINDS.map((k) => [k, 0])) as Record<ViolationKind, number>;

/** The labelled author's id, or null when the query states none. */
async function labelledAuthor(q: EvalQuery): Promise<string | null> {
  if (!q.expect.author) return null;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id::text FROM authors WHERE name = ${q.expect.author} LIMIT 1`;
  if (!rows[0]) throw new Error(`${q.id}: author "${q.expect.author}" is not in the catalog`);
  return rows[0].id;
}

/** Work keys allowed by the query's *labelled* constraints (active, in stock included). */
async function allowedWorks(q: EvalQuery): Promise<Set<string>> {
  const { author, ...hard } = q.expect;
  let authorId: string | null = null;
  if (author) {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id::text FROM authors WHERE name = ${author} LIMIT 1`;
    authorId = rows[0]?.id ?? null;
    if (!authorId) throw new Error(`${q.id}: author "${author}" is not in the catalog`);
  }
  const rows = await prisma.$queryRaw<{ key: string }[]>`
    SELECT DISTINCT w.open_library_key AS key
    FROM products p JOIN works w ON w.id = p.work_id
    WHERE ${hardFilterSql(hard, { authorId })}`;
  return new Set(rows.map((r) => r.key));
}

interface Row {
  id: string;
  recall: number | null;
  rr: number;
  ndcg: number | null;
  top: string[];
  /** Results in the whole ranked list breaking a labelled constraint, by kind. */
  violations: Record<ViolationKind, number>;
  /** "title (kind)" for each, to find them quickly. */
  violating: string[];
}
const results: Record<Mode, Row[]> = { keyword: [], vector: [], hybrid: [] };
let unreachable = 0;

const total = (v: Record<ViolationKind, number>) => VIOLATION_KINDS.reduce((s, k) => s + v[k], 0);
/** Results checked per mode, and how many queries state each kind of constraint. */
let checkedResults = 0;
const statedBy: Record<ViolationKind, number> = noViolations();

for (const q of queries) {
  const allowed = await allowedWorks(q);
  const { author: _author, ...labelledHard } = q.expect;
  const authorId = await labelledAuthor(q);
  if (q.expect.priceMaxCents !== undefined || q.expect.priceMinCents !== undefined)
    statedBy.price++;
  if (q.expect.pagesMax !== undefined) statedBy.pages++;
  if (q.expect.language) statedBy.language++;
  if (authorId) statedBy.author++;
  statedBy.stock++; // every query: results must always be in stock
  if (
    q.exclude?.length ||
    q.expect.genre ||
    q.expect.publishedYearMin !== undefined ||
    q.expect.publishedYearMax !== undefined
  )
    statedBy.other++;
  const excluded = new Set(q.exclude ?? []);
  const reachable = Object.fromEntries(
    Object.entries(q.relevant).filter(([key]) => allowed.has(key) && !excluded.has(key)),
  );
  if (Object.keys(reachable).length === 0) unreachable += 1;

  for (const mode of MODES) {
    const { ranked } = await search.rankForEval(q.query, mode);
    const works: string[] = [];
    for (const result of ranked) {
      const key = workKeyOf.get(result.edition.id);
      if (key && !works.includes(key)) works.push(key);
    }
    const top = works.slice(0, K);
    const violations = noViolations();
    const violating: string[] = [];
    for (const result of ranked) {
      const book = bookOf.get(result.edition.id);
      const kinds = book
        ? hardViolations(book, labelledHard, { authorId }).map(kindOf)
        : (["stock"] as ViolationKind[]); // deleted meanwhile: not sellable
      if (excluded.has(workKeyOf.get(result.edition.id) ?? "")) kinds.push("other");
      for (const kind of new Set(kinds)) {
        violations[kind]++;
        violating.push(`${result.edition.slug} (${kind})`);
      }
    }
    if (mode === "hybrid") checkedResults += ranked.length;
    results[mode].push({
      id: q.id,
      recall: recallAtK(works, reachable, K),
      rr: reciprocalRank(works, reachable, K),
      ndcg: ndcgAtK(works, reachable, K),
      top,
      violations,
      violating,
    });
  }
}

const fmt = (n: number | null) => (n === null ? "  –  " : n.toFixed(3));
const summary = MODES.map((mode) => {
  const rows = results[mode];
  const violationsByKind = Object.fromEntries(
    VIOLATION_KINDS.map((k) => [k, rows.reduce((sum, r) => sum + r.violations[k], 0)]),
  ) as Record<ViolationKind, number>;
  return {
    mode,
    recallAt10: mean(rows.map((r) => r.recall)),
    mrrAt10: mean(rows.map((r) => r.rr)),
    ndcgAt10: mean(rows.map((r) => r.ndcg)),
    violationsByKind,
    violations: total(violationsByKind),
  };
});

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
  `\nConstraint violations: every shown edition of every ranked list (${checkedResults} hybrid results), against the labelled constraints`,
);
console.log(`  ${"".padEnd(46)}${MODES.map((m) => m.padStart(9)).join("")}   stated by`);
for (const k of VIOLATION_KINDS) {
  console.log(
    `  ${KIND_LABEL[k].padEnd(46)}${summary.map((s) => String(s.violationsByKind[k]).padStart(9)).join("")}   ${statedBy[k]} queries`,
  );
}
for (const mode of MODES) {
  for (const r of results[mode]) {
    if (r.violating.length > 0) console.log(`  ✗ ${mode} ${r.id}: ${r.violating.join(", ")}`);
  }
}

if (verbose) {
  console.log("\nPer query (hybrid): recall@10 · MRR@10 · nDCG@10");
  for (const r of results.hybrid) {
    console.log(`  ${r.id.padEnd(30)} ${fmt(r.recall)} · ${fmt(r.rr)} · ${fmt(r.ndcg)}`);
  }
}

// Per query type (a query has several kinds) and the weakest hybrid queries, for the doc.
const kinds = [...new Set(queries.flatMap((q) => q.kinds))].sort();
const byKind = kinds.map((kind) => {
  const ids = new Set(queries.filter((q) => q.kinds.includes(kind)).map((q) => q.id));
  const pick = (mode: Mode) => results[mode].filter((r) => ids.has(r.id));
  return {
    kind,
    queries: ids.size,
    ...Object.fromEntries(MODES.map((mode) => [mode, mean(pick(mode).map((r) => r.ndcg))])),
  } as { kind: string; queries: number } & Record<Mode, number | null>;
});
const weakest = results.hybrid
  .filter((r) => r.recall !== null)
  .sort((a, b) => (a.ndcg ?? 0) - (b.ndcg ?? 0))
  .slice(0, 6)
  .map((r) => {
    const q = queries.find((x) => x.id === r.id)!;
    return { ...r, query: q.query, note: q.note ?? "" };
  });

writeFileSync(
  new URL("../../../search-eval/results.json", import.meta.url),
  `${JSON.stringify({ k: K, queries: queries.length, summary, byKind, perQuery: results }, null, 2)}\n`,
);
console.log("\nWritten to search-eval/results.json");

// ★ docs/SEARCH.md: the generated block between the markers is replaced on every run.
const docUrl = new URL("../../../docs/SEARCH.md", import.meta.url);
const START = "<!-- search-eval:start -->";
const END = "<!-- search-eval:end -->";
const row = (cells: (string | number)[]) => `| ${cells.join(" | ")} |`;
const block = [
  START,
  "",
  `Generated by \`pnpm search:eval\` on ${new Date().toISOString().slice(0, 10)}: ${queries.length} labelled queries (${queries.length - unreachable} with reachable relevant books), top ${K}. Do not edit by hand.`,
  "",
  row(["Mode", "Recall@10", "MRR@10", "nDCG@10", "Constraint violations"]),
  row(["---", "--:", "--:", "--:", "--:"]),
  ...summary.map((s) =>
    row([
      s.mode === "hybrid" ? "**hybrid**" : s.mode,
      fmt(s.recallAt10),
      fmt(s.mrrAt10),
      fmt(s.ndcgAt10),
      s.violations,
    ]),
  ),
  "",
  `Constraint violations, checked on every shown edition of every ranked list (not only the top 10; ${checkedResults} results in hybrid), against the constraints each query is labelled with. Must all be 0.`,
  "",
  row(["Violation", "Queries stating it", ...MODES]),
  row(["---", "--:", ...MODES.map(() => "--:")]),
  ...VIOLATION_KINDS.map((k) =>
    row([KIND_LABEL[k], statedBy[k], ...summary.map((s) => s.violationsByKind[k])]),
  ),
  "",
  "nDCG@10 by query type (a query can have several types):",
  "",
  row(["Type", "Queries", "keyword", "vector", "hybrid"]),
  row(["---", "--:", "--:", "--:", "--:"]),
  ...byKind.map((k) => row([k.kind, k.queries, fmt(k.keyword), fmt(k.vector), fmt(k.hybrid)])),
  "",
  "Weakest hybrid queries (lowest nDCG@10):",
  "",
  row(["Query", "Recall@10", "nDCG@10", "Why (from the labels)"]),
  row(["---", "--:", "--:", "---"]),
  ...weakest.map((w) =>
    row([`\`${w.query}\``, fmt(w.recall), fmt(w.ndcg), w.note.replaceAll("|", "/") || "–"]),
  ),
  "",
  END,
].join("\n");
const doc = readFileSync(docUrl, "utf8");
if (!doc.includes(START) || !doc.includes(END))
  throw new Error("docs/SEARCH.md lost its eval markers");
writeFileSync(
  docUrl,
  doc.slice(0, doc.indexOf(START)) + block + doc.slice(doc.indexOf(END) + END.length),
);
console.log("Updated docs/SEARCH.md");

// ★ The design gate (CHECKLIST 12.4): hybrid must beat both baselines on every metric.
const [keyword, vector, hybrid] = MODES.map((mode) => summary.find((s) => s.mode === mode)!);
const metrics = ["recallAt10", "mrrAt10", "ndcgAt10"] as const;
const losses = metrics.flatMap((m) =>
  [keyword!, vector!]
    .filter((base) => (hybrid![m] ?? 0) <= (base[m] ?? 0))
    .map((base) => `${m}: hybrid ${fmt(hybrid![m])} ≤ ${base.mode} ${fmt(base[m])}`),
);
const violations = summary.reduce((sum, s) => sum + s.violations, 0);
await app.close();
if (losses.length > 0 || violations > 0) {
  console.error(
    `\n✗ Search design gate failed:\n  ${[...losses, ...(violations ? [`${violations} constraint violations`] : [])].join("\n  ")}`,
  );
  process.exit(1);
}
console.log(
  "\n✓ Hybrid beats keyword-only and vector-only on Recall@10, MRR@10 and nDCG@10; 0 violations.",
);
