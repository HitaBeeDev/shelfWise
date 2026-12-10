/**
 * `pnpm search:multilingual`: does the same question in English and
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
import { comparePair, type PairRow } from "./search-multilingual/compare-pair.ts";
import { reportPairs } from "./search-multilingual/report.ts";
import { bootEvalApp, warmUpEmbeddings } from "./support/eval-app.ts";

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

const { app, prisma, ranker } = await bootEvalApp();
await warmUpEmbeddings(app);

const rows: PairRow[] = [];
for (const [en, de] of PAIRS) rows.push(await comparePair(ranker, prisma, en, de));
await app.close();

reportPairs(rows);

const failed = rows.filter((r) => !r.pass);
if (failed.length > 0) {
  console.error(`\n${failed.length} pairs don't overlap enough`);
  process.exitCode = 1;
}
