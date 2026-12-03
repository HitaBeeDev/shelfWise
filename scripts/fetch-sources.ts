// Fetches the raw catalog from Open Library into data/raw/openlibrary/ (gitignored).
//
//   OPEN_LIBRARY_CONTACT_EMAIL=<your email> pnpm fetch:sources
//   pnpm fetch:sources --dry-run      # what it would request, no network
//
// Four steps, all cached on disk so a rerun makes no new calls:
//   1. search.json per subject × language (scripts/catalog-plan.ts): works plus the
//      best-matching edition in that language. ~40 requests.
//   2. The Books API for those editions' ISBNs, 50 per request (page count, physical
//      format, publishers, work key, covers, edition description). ~40 requests.
//   3. Those editions' works through query.json, 50 keys per request, for the work
//      description (the search index has none). ~15 requests.
//   4. Author records, only for authors named in a non-Latin script (村上春樹), through
//      query.json: their Latin spellings (personal_name, alternate_names). ~1 request.
//
// Open Library etiquette (docs/DATA_SOURCES.md): at most 1 request/second, batch
// endpoints only, a User-Agent with a contact email. This script is for a few dozen
// requests; anything bigger is bulk fetching, which isn't allowed (the shop discovers
// further books live, docs/DECISIONS.md D11), and the budget below stops it growing.

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { FEATURED_BOOKS, RECENT_ERAS, RESULTS_PER_SUBJECT, SUBJECTS } from "./catalog-plan.ts";
import { hasNonLatinLetters } from "./lib/author-names.ts";
import { pickIsbn13 } from "./lib/isbn.ts";

const RAW_DIR = join(import.meta.dirname, "..", "data", "raw", "openlibrary");
const BASE = "https://openlibrary.org";
/** Gap between network requests: Open Library allows 1/s unidentified, 3/s identified. */
const REQUEST_GAP_MS = 1_100;
/** ISBNs per Books API request. */
const BATCH_SIZE = 50;
/**
 * Hard ceiling on network requests per run: the seed is a few dozen searches plus their
 * batches. More would be bulk fetching through the API, which Open Library doesn't allow;
 * the shop finds further books live instead (docs/DECISIONS.md D11).
 */
const MAX_REQUESTS = 120;
/** Most results a search may ask for; bigger is bulk fetching. */
const MAX_RESULTS_PER_SEARCH = 100;

const SEARCH_FIELDS = [
  "key",
  "title",
  "subtitle",
  "author_name",
  "author_key",
  "first_publish_year",
  "subject",
  "cover_i",
  "number_of_pages_median",
  "editions",
  "editions.key",
  "editions.title",
  "editions.subtitle",
  "editions.isbn",
  "editions.language",
  "editions.publisher",
  "editions.publish_year",
  "editions.cover_i",
].join(",");

const LANGUAGES = ["eng", "ger"] as const;
type Language = (typeof LANGUAGES)[number];

interface SearchEdition {
  key: string;
  isbn?: string[];
}
interface SearchResponse {
  numFound: number;
  docs: { key: string; editions?: { docs: SearchEdition[] } }[];
}
/** What we store per file: the exact request and Open Library's untouched answer. */
interface Cached<T> {
  url: string;
  fetchedAt: string;
  body: T;
}

const dryRun = process.argv.includes("--dry-run");
let requests = 0;
let lastRequestAt = 0;

function userAgent(): string {
  const email = process.env.OPEN_LIBRARY_CONTACT_EMAIL?.trim();
  // A placeholder (you@example.com, name@yourdomain.com) defeats the point: Open Library uses it to reach us.
  if (
    !email?.includes("@") ||
    /@(?:example\.(?:com|org|net)|yourdomain\.\w+|domain\.\w+)$|^(?:you|name|me|your|your-real-address|your-email|youremail)@/i.test(
      email,
    )
  ) {
    throw new Error(
      "Set OPEN_LIBRARY_CONTACT_EMAIL to a real address (Open Library asks for a contact email in the User-Agent).\n" +
        "  OPEN_LIBRARY_CONTACT_EMAIL=<your email> pnpm fetch:sources",
    );
  }
  return `Shelfwise/0.1 (+https://github.com/HitaBeeDev/book-shop; ${email})`;
}

/** GET with the rate limit, the request budget and a few retries on 429/5xx. */
async function get<T>(url: string): Promise<T> {
  if (++requests > MAX_REQUESTS) {
    throw new Error(
      `More than ${MAX_REQUESTS} requests: that's bulk fetching, which Open Library doesn't allow. The shop discovers books live instead (docs/DECISIONS.md D11).`,
    );
  }
  for (let attempt = 1; ; attempt++) {
    const wait = lastRequestAt + REQUEST_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    const response = await fetch(url, {
      headers: { "User-Agent": userAgent(), Accept: "application/json" },
      signal: AbortSignal.timeout(30_000),
    });
    if (response.ok) return (await response.json()) as T;
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === 3) {
      throw new Error(`${response.status} ${response.statusText} for ${url}`);
    }
    const backoff = Number(response.headers.get("retry-after")) * 1000 || 5_000 * attempt;
    console.warn(`  ${response.status}, retrying in ${backoff / 1000}s…`);
    await sleep(backoff);
  }
}

/** Returns the cached body, or fetches, caches and returns it. */
async function cached<T>(file: string, url: string): Promise<T | null> {
  if (existsSync(file)) {
    return (JSON.parse(await readFile(file, "utf8")) as Cached<T>).body;
  }
  if (dryRun) {
    console.log(`  would fetch ${url}`);
    requests++;
    return null;
  }
  const body = await get<T>(url);
  await mkdir(dirname(file), { recursive: true });
  const entry: Cached<T> = { url, fetchedAt: new Date().toISOString(), body };
  await writeFile(file, `${JSON.stringify(entry, null, 2)}\n`);
  return body;
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function fetchSearches(): Promise<Set<string>> {
  const isbns = new Set<string>();
  for (const { subject } of SUBJECTS) {
    for (const language of LANGUAGES) {
      const limit = RESULTS_PER_SUBJECT[language];
      if (limit > MAX_RESULTS_PER_SEARCH) {
        throw new Error(
          `${limit} results per search is bulk downloading, which Open Library doesn't allow (docs/DECISIONS.md D11).`,
        );
      }
      const params = new URLSearchParams({
        subject,
        language,
        limit: String(limit),
        // Most-read first: popular books are likelier to have a cover and a description.
        sort: "readinglog",
        fields: SEARCH_FIELDS,
      });
      const url = `${BASE}/search.json?${params}`;
      const file = join(RAW_DIR, "search", language as Language, `${slug(subject)}.json`);
      const body = await cached<SearchResponse>(file, url);
      if (!body) continue;
      let found = 0;
      for (const work of body.docs) {
        const isbn = pickIsbn13(work.editions?.docs[0]?.isbn);
        if (isbn) {
          isbns.add(isbn);
          found++;
        }
      }
      console.log(`  ${language} ${subject}: ${body.docs.length} works, ${found} with an ISBN`);
      // The same search limited to recent works (catalog-plan.ts RECENT_ERAS).
      for (const era of RECENT_ERAS) {
        const recent = new URLSearchParams({
          q: era.query,
          subject,
          language,
          limit: String(era.limit),
          sort: "readinglog",
          fields: SEARCH_FIELDS,
        });
        const eraFile = join(
          RAW_DIR,
          "search",
          language as Language,
          era.key,
          `${slug(subject)}.json`,
        );
        const eraBody = await cached<SearchResponse>(eraFile, `${BASE}/search.json?${recent}`);
        if (!eraBody) continue;
        let eraFound = 0;
        for (const work of eraBody.docs) {
          const isbn = pickIsbn13(work.editions?.docs[0]?.isbn);
          if (isbn && !isbns.has(isbn)) {
            isbns.add(isbn);
            eraFound++;
          }
        }
        console.log(
          `  ${language} ${subject} (${era.key}): ${eraBody.docs.length} works, ${eraFound} new`,
        );
      }
    }
  }
  // Pinned recent books: one search by ISBN each, cached like the subject searches.
  for (const { isbn, title } of FEATURED_BOOKS) {
    const params = new URLSearchParams({ q: `isbn:${isbn}`, limit: "1", fields: SEARCH_FIELDS });
    const file = join(RAW_DIR, "search", "featured", `${isbn}.json`);
    const body = await cached<SearchResponse>(file, `${BASE}/search.json?${params}`);
    if (!body) continue;
    isbns.add(isbn);
    console.log(`  featured ${title}: ${body.docs.length > 0 ? "found" : "not found"}`);
  }
  return isbns;
}

/** Books API, 50 ISBNs per request; one file per ISBN so reruns only ask for new ones. */
async function fetchEditions(isbns: Set<string>): Promise<void> {
  const editionDir = join(RAW_DIR, "editions");
  const missing = [...isbns].filter((isbn) => !existsSync(join(editionDir, `${isbn}.json`)));
  console.log(`  ${isbns.size - missing.length} cached, ${missing.length} to fetch`);
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    const params = new URLSearchParams({
      bibkeys: batch.map((isbn) => `ISBN:${isbn}`).join(","),
      jscmd: "details",
      format: "json",
    });
    const url = `${BASE}/api/books?${params}`;
    if (dryRun) {
      console.log(`  would fetch ${batch.length} editions`);
      requests++;
      continue;
    }
    const body = await get<Record<string, unknown>>(url);
    const fetchedAt = new Date().toISOString();
    await mkdir(editionDir, { recursive: true });
    for (const isbn of batch) {
      // Cache misses too (body null), so an ISBN Open Library doesn't know isn't asked
      // for again on every run.
      const entry: Cached<unknown> = { url, fetchedAt, body: body[`ISBN:${isbn}`] ?? null };
      await writeFile(join(editionDir, `${isbn}.json`), `${JSON.stringify(entry, null, 2)}\n`);
    }
    console.log(`  editions ${i + batch.length}/${missing.length}`);
  }
}

/** Work keys ("/works/OL82563W") of the cached editions. */
async function workKeysOf(isbns: Set<string>): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const isbn of isbns) {
    const file = join(RAW_DIR, "editions", `${isbn}.json`);
    if (!existsSync(file)) continue;
    const { body } = JSON.parse(await readFile(file, "utf8")) as Cached<{
      details?: { works?: { key: string }[] };
    } | null>;
    const key = body?.details?.works?.[0]?.key;
    if (key && /^\/works\/OL\d+W$/.test(key)) keys.add(key);
  }
  return keys;
}

/** query.json with a list of keys, 50 per request; one file per work, misses included. */
async function fetchWorks(isbns: Set<string>): Promise<void> {
  const workDir = join(RAW_DIR, "works");
  const keys = await workKeysOf(isbns);
  const fileFor = (key: string) => join(workDir, `${key.split("/").pop()}.json`);
  const missing = [...keys].filter((key) => !existsSync(fileFor(key)));
  console.log(`  ${keys.size - missing.length} cached, ${missing.length} to fetch`);
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    const query = {
      type: "/type/work",
      key: batch,
      title: null,
      description: null,
      limit: BATCH_SIZE,
    };
    const url = `${BASE}/query.json?${new URLSearchParams({ query: JSON.stringify(query) })}`;
    if (dryRun) {
      console.log(`  would fetch ${batch.length} works`);
      requests++;
      continue;
    }
    const body = await get<{ key: string }[]>(url);
    const byKey = new Map(body.map((work) => [work.key, work]));
    const fetchedAt = new Date().toISOString();
    await mkdir(workDir, { recursive: true });
    for (const key of batch) {
      const entry: Cached<unknown> = { url, fetchedAt, body: byKey.get(key) ?? null };
      await writeFile(fileFor(key), `${JSON.stringify(entry, null, 2)}\n`);
    }
    console.log(`  works ${i + batch.length}/${missing.length}`);
  }
}

/** Author keys ("/authors/OL382524A") whose name has non-Latin letters, from the cache. */
async function nonLatinAuthorKeys(isbns: Set<string>): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const isbn of isbns) {
    const file = join(RAW_DIR, "editions", `${isbn}.json`);
    if (!existsSync(file)) continue;
    const { body } = JSON.parse(await readFile(file, "utf8")) as Cached<{
      details?: { authors?: { key?: string; name?: string }[] };
    } | null>;
    for (const author of body?.details?.authors ?? []) {
      if (author.key && author.name && hasNonLatinLetters(author.name)) keys.add(author.key);
    }
  }
  for (const language of LANGUAGES) {
    for (const { subject } of SUBJECTS) {
      const file = join(RAW_DIR, "search", language, `${slug(subject)}.json`);
      if (!existsSync(file)) continue;
      const { body } = JSON.parse(await readFile(file, "utf8")) as Cached<{
        docs: { author_name?: string[]; author_key?: string[] }[];
      }>;
      for (const doc of body.docs) {
        (doc.author_name ?? []).forEach((name, i) => {
          const key = doc.author_key?.[i];
          if (key && hasNonLatinLetters(name)) keys.add(`/authors/${key}`);
        });
      }
    }
  }
  return keys;
}

/** query.json for those authors' Latin spellings; one file per author, misses included. */
async function fetchAuthors(isbns: Set<string>): Promise<void> {
  const authorDir = join(RAW_DIR, "authors");
  const keys = await nonLatinAuthorKeys(isbns);
  const fileFor = (key: string) => join(authorDir, `${key.split("/").pop()}.json`);
  const missing = [...keys].filter((key) => !existsSync(fileFor(key)));
  console.log(`  ${keys.size - missing.length} cached, ${missing.length} to fetch`);
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    const query = {
      type: "/type/author",
      key: batch,
      name: null,
      personal_name: null,
      alternate_names: null,
      limit: BATCH_SIZE,
    };
    const url = `${BASE}/query.json?${new URLSearchParams({ query: JSON.stringify(query) })}`;
    if (dryRun) {
      console.log(`  would fetch ${batch.length} authors`);
      requests++;
      continue;
    }
    const body = await get<{ key: string }[]>(url);
    const byKey = new Map(body.map((author) => [author.key, author]));
    const fetchedAt = new Date().toISOString();
    await mkdir(authorDir, { recursive: true });
    for (const key of batch) {
      const entry: Cached<unknown> = { url, fetchedAt, body: byKey.get(key) ?? null };
      await writeFile(fileFor(key), `${JSON.stringify(entry, null, 2)}\n`);
    }
    console.log(`  authors ${i + batch.length}/${missing.length}`);
  }
}

console.log(dryRun ? "Dry run: nothing is fetched or written.\n" : "");
console.log("1/4 Searches");
const isbns = await fetchSearches();
console.log("\n2/4 Editions");
if (dryRun && isbns.size === 0) {
  const batches = Math.ceil((SUBJECTS.length * LANGUAGES.length * 50) / BATCH_SIZE);
  console.log(`  searches not cached yet: up to ~${batches} edition requests after them`);
} else {
  await fetchEditions(isbns);
}
console.log("\n3/4 Works");
if (dryRun && isbns.size === 0) {
  console.log("  editions not cached yet: ~15 work requests after them");
} else {
  await fetchWorks(isbns);
}
console.log("\n4/4 Authors with non-Latin names");
if (dryRun && isbns.size === 0) {
  console.log("  editions not cached yet: ~1 author request after them");
} else {
  await fetchAuthors(isbns);
}
console.log(
  `\nDone. ${requests} network request(s)${dryRun ? " planned" : ""}. Raw data: ${RAW_DIR}`,
);
