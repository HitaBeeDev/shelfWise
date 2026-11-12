/**
 * `pnpm search:multilingual` (CHECKLIST 12.4): does the same question in English and
 * German find the same books?
 *
 * For every pair below it runs both versions through the real hybrid ranking (Postgres,
 * pgvector, the multilingual embedding model; no cache, no SearchLog) and compares the
 * top 10, one result per work. A pair passes when
 * - both versions parse to the same hard constraints (the filters must not differ), and
 * - at least half of the smaller top 10 is shared (MIN_OVERLAP).
 *
 * Next to each overlap it prints what chance would give: two random top-10s drawn from
 * the books that pass the filters share 10 × 10 / matching works on average, so a high
 * overlap among 13 Krimis says less than among 300 books.
 *
 * Writes search-eval/multilingual.json, rewrites the block between
 * `<!-- search-multilingual:start/end -->` in docs/SEARCH.md and exits with code 1 if a
 * pair fails. Plain Node against dist/, like search-eval.ts.
 */
import { readFileSync, writeFileSync } from "node:fs";

process.env.LOG_LEVEL ??= "warn";

const K = 10;
/** Share of the smaller top 10 both versions must have in common. */
const MIN_OVERLAP = 0.5;

/** The same request in both languages: filters plus text, and pure topic queries. */
const PAIRS: [en: string, de: string][] = [
  ["a thrilling crime novel under 12 euros", "ein spannender Krimi unter 12 Euro"],
  ["a cozy mystery set in winter", "ein gemütlicher Krimi im Winter"],
  ["a short fantasy novel under 300 pages", "ein kurzer Fantasyroman unter 300 Seiten"],
  ["a love story in Paris", "eine Liebesgeschichte in Paris"],
  ["a dystopian novel about surveillance", "ein dystopischer Roman über Überwachung"],
  ["a book about friendship and growing up", "ein Buch über Freundschaft und Erwachsenwerden"],
  ["a family saga across generations", "eine Familiensaga über mehrere Generationen"],
  ["a funny book for the beach under 15 euros", "ein lustiges Buch für den Strand unter 15 Euro"],
  ["a novel about war and its aftermath", "ein Roman über den Krieg und seine Folgen"],
  ["a space adventure", "ein Abenteuer im Weltraum"],
];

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
const { hardFilterSql } = await fromDist<typeof import("../src/modules/search/hard-filters.ts")>(
  "modules/search/hard-filters.js",
);
const { EmbeddingService } = await fromDist<
  typeof import("../src/embeddings/embedding.service.ts")
>("embeddings/embedding.service.js");

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
const prisma = app.get(PrismaService);
const search = app.get(SearchService);
await app.get(EmbeddingService).warmUp();

/** Hard constraints in a stable form, to compare the two parses. */
const filtersOf = (hard: object) =>
  JSON.stringify(
    Object.entries(hard)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b)),
  );

interface Row {
  en: string;
  de: string;
  filters: string;
  sameFilters: boolean;
  matchingWorks: number;
  enTop: string[];
  deTop: string[];
  shared: number;
  /** Size of the smaller top 10: what the overlap is measured against. */
  of: number;
  /** Expected shared works for two random top-10s from the matching books. */
  chance: number;
  pass: boolean;
}

const rows: Row[] = [];
for (const [en, de] of PAIRS) {
  const a = await search.rankForEval(en, "hybrid");
  const b = await search.rankForEval(de, "hybrid");
  const top = (ranked: typeof a.ranked) =>
    ranked.slice(0, K).map((r) => ({ work: r.edition.workId, slug: r.edition.slug }));
  const enTop = top(a.ranked);
  const deTop = top(b.ranked);
  const deWorks = new Set(deTop.map((r) => r.work));
  const shared = enTop.filter((r) => deWorks.has(r.work)).length;
  const of = Math.min(enTop.length, deTop.length);
  const countRows = await prisma.$queryRaw<{ n: number }[]>`
    SELECT count(DISTINCT p.work_id)::int AS n FROM products p
    WHERE ${hardFilterSql(a.hard, a.ctx)}`;
  const matchingWorks = countRows[0]!.n;
  const sameFilters =
    filtersOf(a.hard) === filtersOf(b.hard) &&
    (a.ctx.authorId ?? null) === (b.ctx.authorId ?? null);
  rows.push({
    en,
    de,
    filters: filtersOf(a.hard),
    sameFilters,
    matchingWorks,
    enTop: enTop.map((r) => r.slug),
    deTop: deTop.map((r) => r.slug),
    shared,
    of,
    chance: matchingWorks === 0 ? 0 : (enTop.length * deTop.length) / matchingWorks,
    pass: sameFilters && of > 0 && shared >= Math.ceil(of * MIN_OVERLAP),
  });
}
await app.close();

const failed = rows.filter((r) => !r.pass);
const meanShared = rows.reduce((s, r) => s + r.shared, 0) / rows.length;
const meanChance = rows.reduce((s, r) => s + r.chance, 0) / rows.length;
console.log(
  `\nMultilingual check: ${rows.length} EN/DE pairs, top ${K}, pass at ≥ ${MIN_OVERLAP * 100}% shared`,
);
for (const r of rows) {
  console.log(
    `  ${r.pass ? "ok  " : "FAIL"} ${String(r.shared).padStart(2)}/${r.of} shared (chance ${r.chance.toFixed(1)}, ${r.matchingWorks} works)  ${r.en}  ⇄  ${r.de}`,
  );
  if (!r.sameFilters) console.log("       filters differ between the two versions");
}
console.log(`  mean shared ${meanShared.toFixed(1)} / ${K}, chance ${meanChance.toFixed(1)}`);

writeFileSync(
  new URL("../../../search-eval/multilingual.json", import.meta.url),
  `${JSON.stringify({ k: K, minOverlap: MIN_OVERLAP, meanShared, meanChance, rows }, null, 2)}\n`,
);

const START = "<!-- search-multilingual:start -->";
const END = "<!-- search-multilingual:end -->";
const block = [
  START,
  "",
  `Generated by \`pnpm search:multilingual\` on ${new Date().toISOString().slice(0, 10)}: ${rows.length} pairs, top ${K}. **${rows.length - failed.length} / ${rows.length} pass; on average ${meanShared.toFixed(1)} of ${K} shared, against ${meanChance.toFixed(1)} by chance.** Do not edit by hand.`,
  "",
  "| English | German | Shared in top 10 | By chance | |",
  "| --- | --- | --: | --: | :-: |",
  ...rows.map(
    (r) =>
      `| ${r.en} | ${r.de} | ${r.shared} / ${r.of} | ${r.chance.toFixed(1)} | ${r.pass ? "✓" : r.sameFilters ? "✗" : "✗ filters differ"} |`,
  ),
  "",
  END,
].join("\n");
const docUrl = new URL("../../../docs/SEARCH.md", import.meta.url);
const doc = readFileSync(docUrl, "utf8");
if (!doc.includes(START) || !doc.includes(END))
  throw new Error("docs/SEARCH.md lost its multilingual markers");
writeFileSync(
  docUrl,
  doc.slice(0, doc.indexOf(START)) + block + doc.slice(doc.indexOf(END) + END.length),
);
console.log("\nWritten to search-eval/multilingual.json and docs/SEARCH.md");

if (failed.length > 0) {
  console.error(`\n${failed.length} pairs don't overlap enough`);
  process.exitCode = 1;
}
