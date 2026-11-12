/**
 * `pnpm search:like` (CHECKLIST 12.4): for well-known books, would a reader agree with
 * the top 5 of "books like X"?
 *
 * Runs every query in search-eval/like.json through the real hybrid ranking (no cache, no
 * SearchLog) and looks each of the top 5 up in that file's human judgements: `fits`
 * (a reader of X would plausibly pick it up next) or not, with a one-line reason. A query
 * passes when the "like X" book was recognised and at least MIN_FITS of its top 5 fit.
 *
 * A result nobody has judged yet counts as **unjudged** and fails the query: after a
 * ranking change the new results must be read and labelled, never assumed to fit. The
 * script prints them with their genre and author to make labelling quick.
 *
 * Writes search-eval/like-results.json, rewrites the block between
 * `<!-- search-like:start/end -->` in docs/SEARCH.md and exits with code 1 if a query
 * fails. Plain Node against dist/, like search-eval.ts.
 */
import { readFileSync, writeFileSync } from "node:fs";

process.env.LOG_LEVEL ??= "warn";

const TOP = 5;
/** "Most of the top 5". */
const MIN_FITS = 3;

interface LikeQuery {
  query: string;
  /** Open Library work key → judgement of that work as a result for this query. */
  judged: Record<string, { fits: boolean; why: string }>;
}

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
const { QueryVectorService } = await fromDist<
  typeof import("../src/modules/search/query-vector.service.ts")
>("modules/search/query-vector.service.js");
const { parseQuery } = await fromDist<typeof import("../src/modules/search/parse-query.ts")>(
  "modules/search/parse-query.js",
);
const { EmbeddingService } = await fromDist<
  typeof import("../src/embeddings/embedding.service.ts")
>("embeddings/embedding.service.js");

const labelsUrl = new URL("../../../search-eval/like.json", import.meta.url);
const { queries } = JSON.parse(readFileSync(labelsUrl, "utf8")) as { queries: LikeQuery[] };

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
const prisma = app.get(PrismaService);
const search = app.get(SearchService);
const queryVectors = app.get(QueryVectorService);
await app.get(EmbeddingService).warmUp();

const books = await prisma.$queryRaw<
  { id: string; key: string; title: string; authors: string; genre: string }[]
>`
  SELECT p.id::text, w.open_library_key AS key, p.title, p.author_names AS authors,
         g.slug AS genre
  FROM products p JOIN works w ON w.id = p.work_id JOIN genres g ON g.id = p.genre_id`;
const byId = new Map(books.map((b) => [b.id, b]));

interface Row {
  query: string;
  likeBook: string | null;
  top: {
    key: string;
    title: string;
    authors: string;
    genre: string;
    fits: boolean | null;
    why: string;
  }[];
  fits: number;
  unjudged: number;
  pass: boolean;
}

const rows: Row[] = [];
for (const { query, judged } of queries) {
  const { likeBook } = await queryVectors.build(parseQuery(query));
  const { ranked } = await search.rankForEval(query, "hybrid");
  const top = ranked.slice(0, TOP).map((r) => {
    const book = byId.get(r.edition.id)!;
    const label = judged[book.key];
    return {
      key: book.key,
      title: book.title,
      authors: book.authors,
      genre: book.genre,
      fits: label?.fits ?? null,
      why: label?.why ?? "",
    };
  });
  const fits = top.filter((t) => t.fits === true).length;
  const unjudged = top.filter((t) => t.fits === null).length;
  rows.push({
    query,
    likeBook: likeBook ? `${likeBook.title} (${likeBook.authorNames})` : null,
    top,
    fits,
    unjudged,
    pass: likeBook !== null && unjudged === 0 && fits >= MIN_FITS,
  });
}
await app.close();

const failed = rows.filter((r) => !r.pass);
const mark = (fits: boolean | null) => (fits === null ? "?" : fits ? "✓" : "✗");
console.log(
  `\n"Books like X" check: ${rows.length} books, top ${TOP}, pass at ≥ ${MIN_FITS} fitting`,
);
for (const r of rows) {
  console.log(
    `\n  ${r.pass ? "ok  " : "FAIL"} ${r.query}  →  like ${r.likeBook ?? "(book not recognised)"}: ${r.fits}/${TOP} fit${r.unjudged ? `, ${r.unjudged} unjudged` : ""}`,
  );
  for (const t of r.top) {
    console.log(
      `       ${mark(t.fits)} ${t.key.padEnd(12)} ${t.title} — ${t.authors} [${t.genre}]`,
    );
  }
}

writeFileSync(
  new URL("../../../search-eval/like-results.json", import.meta.url),
  `${JSON.stringify({ top: TOP, minFits: MIN_FITS, rows }, null, 2)}\n`,
);

const START = "<!-- search-like:start -->";
const END = "<!-- search-like:end -->";
const cell = (text: string) => text.replaceAll("|", "\\|");
const block = [
  START,
  "",
  `Generated by \`pnpm search:like\` on ${new Date().toISOString().slice(0, 10)}: ${rows.length} books, top ${TOP}, judgements from [\`search-eval/like.json\`](../search-eval/like.json). **${rows.length - failed.length} / ${rows.length} pass; ${rows.reduce((s, r) => s + r.fits, 0)} of ${rows.length * TOP} results fit.** Do not edit by hand.`,
  "",
  "| Query | Top 5 (✓ fits, ✗ doesn't) | Fit | |",
  "| --- | --- | --: | :-: |",
  ...rows.map(
    (r) =>
      `| ${cell(r.query)} | ${r.top.map((t) => `${mark(t.fits)} ${cell(t.title)}`).join("<br>")} | ${r.fits} / ${TOP} | ${r.pass ? "✓" : "✗"} |`,
  ),
  "",
  END,
].join("\n");
const docUrl = new URL("../../../docs/SEARCH.md", import.meta.url);
const doc = readFileSync(docUrl, "utf8");
if (!doc.includes(START) || !doc.includes(END))
  throw new Error("docs/SEARCH.md lost its search-like markers");
writeFileSync(
  docUrl,
  doc.slice(0, doc.indexOf(START)) + block + doc.slice(doc.indexOf(END) + END.length),
);
console.log("\nWritten to search-eval/like-results.json and docs/SEARCH.md");

if (failed.length > 0) {
  console.error(`\n${failed.length} queries fail (too few fitting or unjudged results)`);
  process.exitCode = 1;
}
