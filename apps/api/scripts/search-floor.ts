/**
 * Measures the search relevance floor: how far is too far for a vector hit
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
import { type FloorQuery, nonsenseDistances, relevantDistances } from "./search-floor/distances.ts";
import { measureEvidenceRule } from "./search-floor/evidence-rule.ts";
import { floorProbes } from "./search-floor/probes.ts";
import { writeFloorReport } from "./search-floor/report.ts";
import { bootEvalApp } from "./support/eval-app.ts";
import { readEvalLabels } from "./support/generated-output.ts";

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

const { queries } = readEvalLabels<{ queries: FloorQuery[] }>("queries.json");

const { app, prisma } = await bootEvalApp();
const probes = floorProbes(app);

const { distances, bestRelevant } = await relevantDistances(prisma, probes, queries);
const nonsense = await nonsenseDistances(probes, NONSENSE);
// Measured on every real query we have.
const evidenceRule = await measureEvidenceRule(
  prisma,
  probes,
  queries.map((q) => q.query),
  NONSENSE,
);

writeFloorReport({ distances, bestRelevant, nonsense, evidenceRule });
await app.close();
