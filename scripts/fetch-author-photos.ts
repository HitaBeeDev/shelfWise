// Fetches author portraits for the catalog from Wikidata (which picture) and Wikimedia
// Commons (its licence, author and thumbnail) into data/raw/wikidata/author-photos.json
// (gitignored). Run after `pnpm normalize`, then `pnpm normalize` again to attach them:
//
//   pnpm fetch:author-photos              # cached: no request when the file is there
//   pnpm fetch:author-photos --refresh    # ask again
//
// Only Open Library author keys and Commons file names are sent (public identifiers);
// ~2 SPARQL requests and ~4 Commons requests, one a second. Which photos are kept, and
// why, is in scripts/lib/author-photos.ts (docs/DATA_SOURCES.md).

import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import {
  AUTHORS_PER_QUERY,
  authorPhotosQuery,
  catalogAuthorKeys,
  type CommonsPage,
  commonsFileName,
  commonsInfoUrl,
  FILES_PER_REQUEST,
  type PhotoRow,
} from "./lib/author-photos.ts";

const ROOT = join(import.meta.dirname, "..", "data", "raw");
const OUT = join(ROOT, "wikidata", "author-photos.json");
const BOOKS = join(ROOT, "normalized", "books.json");
const ENDPOINT = "https://query.wikidata.org/sparql";
/** Wikimedia asks bots to say what they are; no personal contact details. */
const USER_AGENT = "ShelfwiseCatalogFetch/1.0 (book shop demo; seed data)";
const MAX_REQUESTS = 20;

if (existsSync(OUT) && !process.argv.includes("--refresh")) {
  console.log(`Cached: ${OUT} (--refresh to ask again)`);
  process.exit(0);
}
if (!existsSync(BOOKS)) throw new Error("No normalized catalog yet: run pnpm normalize");

const keys = catalogAuthorKeys(
  JSON.parse(readFileSync(BOOKS, "utf8")) as Parameters<typeof catalogAuthorKeys>[0],
);
const chunks = <T>(list: T[], size: number) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
    list.slice(i * size, (i + 1) * size),
  );

const keyBatches = chunks(keys, AUTHORS_PER_QUERY);
let requests = 0;
const budget = () => {
  if (++requests > MAX_REQUESTS) throw new Error(`Over budget: ${MAX_REQUESTS} requests`);
};

const rows: PhotoRow[] = [];
for (const [i, batch] of keyBatches.entries()) {
  if (i > 0) await sleep(1_100);
  budget();
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/sparql-results+json",
      "User-Agent": USER_AGENT,
    },
    body: new URLSearchParams({ query: authorPhotosQuery(batch) }),
  });
  if (!response.ok) throw new Error(`Wikidata ${response.status}: ${await response.text()}`);
  const json = (await response.json()) as { results: { bindings: PhotoRow[] } };
  rows.push(...json.results.bindings);
  console.log(`  ${batch.length} authors → ${json.results.bindings.length} pictures`);
}

const files = [
  ...new Set(rows.map((r) => commonsFileName(r.image.value)).filter((f) => f !== null)),
].sort();
const pages: CommonsPage[] = [];
for (const batch of chunks(files, FILES_PER_REQUEST)) {
  await sleep(1_100);
  budget();
  const response = await fetch(commonsInfoUrl(batch), {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
  });
  if (!response.ok) throw new Error(`Commons ${response.status}: ${await response.text()}`);
  const json = (await response.json()) as { query?: { pages?: CommonsPage[] } };
  pages.push(...(json.query?.pages ?? []));
  console.log(`  ${batch.length} files → ${json.query?.pages?.length ?? 0} pages`);
}

await mkdir(join(ROOT, "wikidata"), { recursive: true });
await writeFile(
  OUT,
  JSON.stringify(
    { fetchedAt: new Date().toISOString(), authors: keys.length, rows, pages },
    null,
    2,
  ),
);
console.log(`Wrote ${rows.length} pictures, ${pages.length} Commons pages to ${OUT}`);
