/**
 * `pnpm search:filters`: do strict filters ever starve the results?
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
import { checkQuery, type FilterRow } from "./search-filters/check-query.ts";
import { printFilterReport, writeFilterReport } from "./search-filters/report.ts";
import { bootEvalApp, warmUpEmbeddings } from "./support/eval-app.ts";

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

const { app, prisma, ranker } = await bootEvalApp();
const embeddings = await warmUpEmbeddings(app);

const rows: FilterRow[] = [];
for (const query of QUERIES) rows.push(await checkQuery(ranker, prisma, embeddings.model, query));
const books = (await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM products`)[0]!
  .n;
await app.close();

printFilterReport(rows, books);
writeFilterReport(rows, books);

const failed = rows.filter((r) => !r.pass);
if (failed.length > 0) {
  console.error(`\n${failed.length} strict queries came back short`);
  process.exitCode = 1;
}
