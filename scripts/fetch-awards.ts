// Fetches the catalog's awards and nominations from Wikidata into
// data/raw/wikidata/awards.json (gitignored). Run after `pnpm fetch:sources`, then
// `pnpm normalize` picks them up:
//
//   pnpm fetch:awards              # cached: no request when the file is there
//   pnpm fetch:awards --refresh    # ask again
//
// The work keys come from the Open Library editions already fetched. Only those keys
// are sent (public catalog identifiers); ~3 POST requests to the SPARQL endpoint, one
// a second. Wikidata data is CC0 (docs/DATA_SOURCES.md).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { type AwardRow, awardsQuery, WORKS_PER_QUERY } from "./lib/awards.ts";

const ROOT = join(import.meta.dirname, "..", "data", "raw");
const OUT = join(ROOT, "wikidata", "awards.json");
const ENDPOINT = "https://query.wikidata.org/sparql";
/** Wikimedia asks bots to say what they are; no personal contact details. */
const USER_AGENT = "ShelfwiseCatalogFetch/1.0 (book shop demo; seed data)";
const MAX_REQUESTS = 10;

if (existsSync(OUT) && !process.argv.includes("--refresh")) {
  console.log(`Cached: ${OUT} (--refresh to ask again)`);
  process.exit(0);
}

const editionsDir = join(ROOT, "openlibrary", "editions");
if (!existsSync(editionsDir))
  throw new Error("No Open Library editions yet: run pnpm fetch:sources");
const keys = new Set<string>();
for (const file of readdirSync(editionsDir)) {
  const { body } = JSON.parse(readFileSync(join(editionsDir, file), "utf8")) as {
    body: { details?: { works?: { key: string }[] } } | null;
  };
  const key = body?.details?.works?.[0]?.key?.split("/").pop();
  if (key && /^OL\d+W$/.test(key)) keys.add(key);
}

const all = [...keys].sort();
const batches = Array.from({ length: Math.ceil(all.length / WORKS_PER_QUERY) }, (_, i) =>
  all.slice(i * WORKS_PER_QUERY, (i + 1) * WORKS_PER_QUERY),
);
if (batches.length > MAX_REQUESTS) throw new Error(`${batches.length} requests: over budget`);

const rows: AwardRow[] = [];
for (const [i, batch] of batches.entries()) {
  if (i > 0) await sleep(1_100);
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/sparql-results+json",
      "User-Agent": USER_AGENT,
    },
    body: new URLSearchParams({ query: awardsQuery(batch) }),
  });
  if (!response.ok) throw new Error(`Wikidata ${response.status}: ${await response.text()}`);
  const json = (await response.json()) as { results: { bindings: AwardRow[] } };
  rows.push(...json.results.bindings);
  console.log(`  ${batch.length} works → ${json.results.bindings.length} rows`);
}

await mkdir(join(ROOT, "wikidata"), { recursive: true });
await writeFile(
  OUT,
  JSON.stringify(
    { url: ENDPOINT, fetchedAt: new Date().toISOString(), works: all.length, rows },
    null,
    2,
  ),
);
console.log(`Wrote ${rows.length} rows for ${all.length} works to ${OUT}`);
