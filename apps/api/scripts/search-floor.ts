/**
 * Measures the search relevance floor (CHECKLIST 18): how far is too far for a vector hit
 * to count, with no keyword, title or author match to back it up?
 *
 *   pnpm --filter @shelfwise/api build && pnpm --filter @shelfwise/api search:floor
 *
 * For every labelled query in search-eval/queries.json: the cosine distance of each
 * relevant book in the vector half's list (the query's own hard filters applied). For a
 * set of nonsense queries: the distance of the nearest book. Then, for candidate floors,
 * how many relevant hits a floor would cut and how many nonsense queries it would empty.
 * Writes search-eval/floor.json. Rerun after changing the embedding model.
 */
import { readFileSync, writeFileSync } from "node:fs";

process.env.LOG_LEVEL ??= "warn";

const { NestFactory } = await import("@nestjs/core");
const fromDist = <T>(path: string) =>
  import(new URL(`../dist/${path}`, import.meta.url).href) as Promise<T>;

const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { PrismaService } = await fromDist<typeof import("../src/prisma/prisma.service.ts")>(
  "prisma/prisma.service.js",
);
const { QueryVectorService } = await fromDist<
  typeof import("../src/modules/search/query-vector.service.ts")
>("modules/search/query-vector.service.js");
const { VectorSearchService } = await fromDist<
  typeof import("../src/modules/search/vector-search.service.ts")
>("modules/search/vector-search.service.js");
const { parseQuery } = await fromDist<typeof import("../src/modules/search/parse-query.ts")>(
  "modules/search/parse-query.js",
);
const { KeywordSearchService } = await fromDist<
  typeof import("../src/modules/search/keyword-search.service.ts")
>("modules/search/keyword-search.service.js");
const { SearchService } = await fromDist<typeof import("../src/modules/search/search.service.ts")>(
  "modules/search/search.service.js",
);

/** Typed nonsense, English- and German-looking, plus keyboard mashing. */
const NONSENSE = [
  "xqzw nonexistent blorft",
  "asdfghjkl",
  "qwertzuiop",
  "zzzzzz",
  "blorft snarg wibble",
  "flimflam quorbish",
  "xyzzy plugh",
  "gnurpel wöbbelkram",
  "schnurzelpfrumpf",
  "kvarg dellbrück fipp",
  "lorem ipsum dolor sit amet",
  "aaaa bbbb cccc",
  "jkjkjkjk",
  "qqq www eee",
  "mxyzptlk",
  "prrrt zonk bligg",
  "vlorp tunderkase",
  "hjhjhj gfgf",
  "wubba lubba",
  "trelligorf banquosh",
];

interface EvalQuery {
  id: string;
  query: string;
  relevant: Record<string, number>;
}
const evalFile = new URL("../../../search-eval/queries.json", import.meta.url);
const { queries } = JSON.parse(readFileSync(evalFile, "utf8")) as { queries: EvalQuery[] };

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
const prisma = app.get(PrismaService);
const queryVectors = app.get(QueryVectorService);
const vectors = app.get(VectorSearchService);

const editions = await prisma.$queryRaw<{ id: string; key: string }[]>`
  SELECT p.id::text, w.open_library_key AS key FROM products p JOIN works w ON w.id = p.work_id`;
const workKeyOf = new Map(editions.map((e) => [e.id, e.key]));

/** The vector half for one query, as search runs it (its hard filters, the "like" book). */
async function vectorHits(q: string) {
  const parse = parseQuery(q);
  const { vector, excludeWorkIds } = await queryVectors.build(parse);
  if (!vector) return null;
  return vectors.search(vector, parse.hard, { excludeWorkIds });
}

const relevantDistances: { id: string; query: string; work: string; distance: number }[] = [];
const bestRelevant: number[] = [];
for (const q of queries) {
  const hits = await vectorHits(q.query);
  if (!hits) continue;
  const mine = hits.filter((h) => q.relevant[workKeyOf.get(h.id) ?? ""] !== undefined);
  for (const h of mine) {
    relevantDistances.push({
      id: q.id,
      query: q.query,
      work: workKeyOf.get(h.id)!,
      distance: h.distance,
    });
  }
  if (mine.length) bestRelevant.push(Math.min(...mine.map((h) => h.distance)));
}

const nonsense: { query: string; nearest: number }[] = [];
for (const q of NONSENSE) {
  const hits = await vectorHits(q);
  if (hits?.length) nonsense.push({ query: q, nearest: hits[0]!.distance });
}

const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
const quantile = (xs: number[], p: number) =>
  sorted(xs)[Math.min(xs.length - 1, Math.floor(p * xs.length))]!;
const round = (x: number) => Math.round(x * 1000) / 1000;

/*
 * The other candidate rule: keep results only when the query has some evidence besides
 * the vector, i.e. a keyword / title / author match, a parsed filter or preference, a
 * resolved author, or a resolved "like" book. Measured on every real query we have.
 */
const keywords = app.get(KeywordSearchService);
const searchService = app.get(SearchService);
async function evidence(q: string): Promise<string[]> {
  const parse = parseQuery(q);
  const why: string[] = [];
  if (Object.keys(parse.hard).length) why.push("filter");
  if (parse.soft.preferShort || parse.soft.preferHardcover) why.push("preference");
  const author = parse.authorText ? await searchService.resolveAuthor(parse.authorText) : null;
  if (author) why.push("author");
  const { likeBook, excludeWorkIds } = await queryVectors.build(parse);
  if (likeBook) why.push("like");
  const text = [parse.semanticText, parse.likeText && !excludeWorkIds.length ? parse.likeText : ""]
    .filter(Boolean)
    .join(" ");
  if (text) {
    const hits = await keywords.search(text, parse.hard, {
      authorId: author?.id ?? null,
      excludeWorkIds,
    });
    if (hits.fullText.length) why.push("fullText");
    if (hits.title.length) why.push("title");
    if (hits.author.length) why.push("authorTypo");
  }
  return why;
}
const read = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../search-eval/${name}`, import.meta.url), "utf8"),
  ) as Record<string, unknown>;
const realQueries = new Set<string>([
  ...queries.map((q) => q.query),
  ...(read("multilingual.json").rows as { en: string; de: string }[]).flatMap((r) => [r.en, r.de]),
  ...(read("like.json").queries as { query: string }[]).map((q) => q.query),
  ...(read("filters.json").rows as { query: string }[]).map((r) => r.query),
]);
const logged = await prisma.$queryRaw<{ query: string }[]>`SELECT DISTINCT query FROM search_logs`;
const typed = logged
  .map((l) => l.query)
  .filter((q) => !NONSENSE.includes(q) && !realQueries.has(q));
const withoutEvidence: { set: string; query: string; nearest: number | null }[] = [];
for (const [set, list] of [
  ["eval", [...realQueries]],
  ["typed in the shop", typed],
] as const) {
  for (const q of list)
    if ((await evidence(q)).length === 0) {
      const hits = await vectorHits(q);
      withoutEvidence.push({ set, query: q, nearest: hits?.[0] ? round(hits[0].distance) : null });
    }
}
const nonsenseWithEvidence: { query: string; why: string[] }[] = [];
for (const q of NONSENSE) {
  const why = await evidence(q);
  if (why.length) nonsenseWithEvidence.push({ query: q, why });
}

const all = relevantDistances.map((r) => r.distance);
const candidates = [0.5, 0.53, 0.54, 0.55, 0.6, 0.62, 0.64, 0.66, 0.68, 0.7, 0.72, 0.75, 0.8];
const table = candidates.map((floor) => ({
  maxDistance: floor,
  relevantHitsCut: all.filter((d) => d > floor).length,
  relevantHitsCutShare: round(all.filter((d) => d > floor).length / all.length),
  queriesLosingTheirBestHit: bestRelevant.filter((d) => d > floor).length,
  nonsenseEmptied: nonsense.filter((n) => n.nearest > floor).length,
}));

const report = {
  $comment:
    "pnpm search:floor (apps/api/scripts/search-floor.ts): cosine distances of labelled relevant books in the vector list vs the nearest book for nonsense queries. Decides MAX_UNSUPPORTED_VECTOR_DISTANCE (relevance-floor.ts): queries without other evidence keep vector hits only if the nearest is within it.",
  measuredAt: new Date().toISOString().slice(0, 10),
  relevant: {
    hits: all.length,
    queries: bestRelevant.length,
    p50: round(quantile(all, 0.5)),
    p90: round(quantile(all, 0.9)),
    p99: round(quantile(all, 0.99)),
    max: round(Math.max(...all)),
    bestPerQueryMax: round(Math.max(...bestRelevant)),
  },
  nonsense: {
    queries: nonsense.length,
    nearestMin: round(Math.min(...nonsense.map((n) => n.nearest))),
    nearestMedian: round(
      quantile(
        nonsense.map((n) => n.nearest),
        0.5,
      ),
    ),
    each: nonsense.map((n) => ({ query: n.query, nearest: round(n.nearest) })),
  },
  floors: table,
  evidenceRule: {
    realQueries: realQueries.size + typed.length,
    evalQueries: realQueries.size,
    typedInShop: typed.length,
    realWithoutEvidence: withoutEvidence,
    nonsenseWithEvidence,
  },
  farthestRelevant: [...relevantDistances]
    .sort((a, b) => b.distance - a.distance)
    .slice(0, 10)
    .map((r) => ({ ...r, distance: round(r.distance) })),
};
writeFileSync(
  new URL("../../../search-eval/floor.json", import.meta.url),
  `${JSON.stringify(report, null, 2)}\n`,
);
console.log(
  JSON.stringify(
    { relevant: report.relevant, nonsense: { ...report.nonsense, each: undefined } },
    null,
    2,
  ),
);
console.table(table);
console.table(report.nonsense.each);
console.table(report.farthestRelevant);
console.log(JSON.stringify(report.evidenceRule, null, 2));
await app.close();
