/**
 * `pnpm search:like`: for well-known books, would a reader agree with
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
import { type LikeRow, printLikeReport, writeLikeReport } from "./search-like/report.ts";
import { bootEvalApp, fromDist, warmUpEmbeddings } from "./support/eval-app.ts";
import { readEvalLabels } from "./support/generated-output.ts";

const TOP = 5;
/** "Most of the top 5". */
const MIN_FITS = 3;

interface LikeQuery {
  query: string;
  /** Open Library work key → judgement of that work as a result for this query. */
  judged: Record<string, { fits: boolean; why: string }>;
}

const { QueryVectorService } = await fromDist<
  typeof import("../src/modules/search/query-vector.service.ts")
>("modules/search/query-vector.service.js");
const { parseQuery } = await fromDist<typeof import("../src/modules/search/parse-query.ts")>(
  "modules/search/parse-query.js",
);

const { queries } = readEvalLabels<{ queries: LikeQuery[] }>("like.json");

const { app, prisma, ranker } = await bootEvalApp();
const queryVectors = app.get(QueryVectorService);
await warmUpEmbeddings(app);

const books = await prisma.$queryRaw<
  { id: string; key: string; title: string; authors: string; genre: string }[]
>`
  SELECT p.id::text, w.open_library_key AS key, p.title, p.author_names AS authors,
         g.slug AS genre
  FROM products p JOIN works w ON w.id = p.work_id JOIN genres g ON g.id = p.genre_id`;
const byId = new Map(books.map((b) => [b.id, b]));

const rows: LikeRow[] = [];
for (const { query, judged } of queries) {
  const { likeBook } = await queryVectors.build(parseQuery(query));
  const { ranked } = await ranker.rankForEval(query, "hybrid");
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

printLikeReport(rows, TOP, MIN_FITS);
writeLikeReport(rows, TOP, MIN_FITS);

const failed = rows.filter((r) => !r.pass);
if (failed.length > 0) {
  console.error(`\n${failed.length} queries fail (too few fitting or unjudged results)`);
  process.exitCode = 1;
}
