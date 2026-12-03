// Turns the cached Open Library data into seed-ready books (CHECKLIST 8.2).
//
//   pnpm normalize        # after pnpm fetch:sources; no network
//
// Reads data/raw/openlibrary/ and data/shelfwise-descriptions.json, maps every edition
// through normalizeEdition() into the shared BookSeed schema, merges duplicate Open
// Library works and authors (groupCatalog), and writes:
//   data/raw/normalized/books.json     valid BookSeed[], what prisma/seed.ts reads
//   data/raw/normalized/rejected.json  every rejected edition with all its reasons
//   data/raw/normalized/report.md      readable summary: catalog, reasons, examples
// Fails (exit 1) if fewer than CATALOG_SIZE.min books survive; trims to CATALOG_SIZE.max.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { BookSeed } from "@shelfwise/shared";

import {
  CATALOG_SIZE,
  FEATURED_BOOKS,
  LANGUAGE_MIX,
  RECENT_ERAS,
  SUBJECTS,
} from "./catalog-plan.ts";
import type { ShelfwiseDescription } from "./lib/descriptions.ts";
import { type AuthorRecord, nonLatinLeftovers, romanizeAuthors } from "./lib/author-names.ts";
import {
  type CommonsPage,
  type PhotoRow,
  photosByAuthor,
  withAuthorPhotos,
} from "./lib/author-photos.ts";
import { type AwardRow, awardsFromRows, withAwards } from "./lib/awards.ts";
import { applyCreditFixes } from "./lib/credit-fixes.ts";
import { groupCatalog } from "./lib/group.ts";
import { pickIsbn13 } from "./lib/isbn.ts";
import { normalizeReport } from "./lib/report.ts";
import {
  dedupeEditions,
  type EditionDetails,
  normalizeEdition,
  type SearchHit,
} from "./lib/normalize-edition.ts";

const DATA = join(import.meta.dirname, "..", "data");
const RAW = join(DATA, "raw", "openlibrary");
const OUT = join(DATA, "raw", "normalized");

const read = <T>(file: string): T | null =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { body: T | null }).body : null;

/** ISBN → the first search hit that found it, in catalog-plan order (that sets the genre). */
function searchHits(): Map<string, SearchHit> {
  const hits = new Map<string, SearchHit>();
  // Pinned recent books first: their genre is set in the plan, not by a subject search.
  for (const { isbn, genre } of FEATURED_BOOKS) {
    const body = read<{
      docs: (SearchHit["work"] & {
        editions?: { docs: (SearchHit["edition"] & { isbn?: string[] })[] };
      })[];
    }>(join(RAW, "search", "featured", `${isbn}.json`));
    const doc = body?.docs[0];
    const edition =
      doc?.editions?.docs.find((e) => e.isbn?.includes(isbn)) ?? doc?.editions?.docs[0];
    if (doc && edition) hits.set(isbn, { genre, work: doc, edition });
  }
  for (const { subject, genre } of SUBJECTS) {
    for (const language of ["eng", "ger"]) {
      const slug = subject
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      // The all-time search first, then the recent-era ones (catalog-plan.ts RECENT_ERAS).
      const files = [
        join(RAW, "search", language, `${slug}.json`),
        ...RECENT_ERAS.map((era) => join(RAW, "search", language, era.key, `${slug}.json`)),
      ];
      for (const file of files) {
        const body = read<{
          docs: (SearchHit["work"] & {
            editions?: { docs: (SearchHit["edition"] & { isbn?: string[] })[] };
          })[];
        }>(file);
        for (const doc of body?.docs ?? []) {
          const edition = doc.editions?.docs[0];
          const isbn = pickIsbn13(edition?.isbn);
          if (isbn && edition && !hits.has(isbn)) hits.set(isbn, { genre, work: doc, edition });
        }
      }
    }
  }
  return hits;
}

/**
 * Above CATALOG_SIZE.max: keep about LANGUAGE_MIX per language, preferring books with a
 * cover and an Open Library description; ties broken by ISBN so the result is stable.
 */
function trim(books: BookSeed[]): BookSeed[] {
  if (books.length <= CATALOG_SIZE.max) return books;
  const score = (b: BookSeed) =>
    (b.coverId ? 2 : 0) + (b.descriptionSource === "OPEN_LIBRARY" ? 1 : 0);
  const ranked = [...books].sort((a, b) => score(b) - score(a) || a.isbn.localeCompare(b.isbn));
  const kept: BookSeed[] = [];
  for (const language of ["en", "de"] as const) {
    const quota = Math.round(CATALOG_SIZE.max * LANGUAGE_MIX[language]);
    kept.push(...ranked.filter((b) => b.language === language).slice(0, quota));
  }
  // Fill any unused quota from the other language.
  for (const book of ranked) {
    if (kept.length >= CATALOG_SIZE.max) break;
    if (!kept.includes(book)) kept.push(book);
  }
  return kept.sort((a, b) => a.isbn.localeCompare(b.isbn));
}

const count = <T>(items: T[], key: (item: T) => string) =>
  Object.fromEntries(
    Object.entries(
      items.reduce<Record<string, number>>((acc, item) => {
        acc[key(item)] = (acc[key(item)] ?? 0) + 1;
        return acc;
      }, {}),
    ).sort((a, b) => b[1] - a[1]),
  );

const shelfwise = JSON.parse(
  readFileSync(join(DATA, "shelfwise-descriptions.json"), "utf8"),
) as Record<string, ShelfwiseDescription>;
const hits = searchHits();
const books: BookSeed[] = [];
const rejected: { isbn: string; title: string; reasons: string[] }[] = [];

// One entry per ISBN-13 and per Open Library edition record (two ISBNs can lead to one).
const entries = readdirSync(join(RAW, "editions")).map((file) => {
  const body = read<{ details?: EditionDetails; preview?: string; preview_url?: string }>(
    join(RAW, "editions", file),
  );
  return {
    isbn: file.replace(/\.json$/, ""),
    details: body?.details ?? null,
    preview: body ? { preview: body.preview, preview_url: body.preview_url } : null,
  };
});
const { kept, duplicates } = dedupeEditions(entries);
rejected.push(...duplicates);

// Facts the plan fills in for pinned books (publisher listings; see catalog-plan.ts).
const fixes = new Map(FEATURED_BOOKS.flatMap((b) => (b.fix ? [[b.isbn, b.fix] as const] : [])));

for (const { isbn, details: raw, preview } of kept) {
  const fix = fixes.get(isbn);
  const details =
    raw && fix
      ? {
          ...raw,
          physical_format: raw.physical_format ?? fix.format,
          number_of_pages: fix.pages ?? raw.number_of_pages,
          subjects: raw.subjects?.length ? raw.subjects : fix.subjects,
        }
      : raw;
  const workKey = details?.works?.[0]?.key?.split("/").pop();
  const work = workKey
    ? read<{ title?: string; description?: string }>(join(RAW, "works", `${workKey}.json`))
    : null;
  const result = normalizeEdition({
    isbn,
    details,
    work,
    hit: hits.get(isbn) ?? null,
    shelfwise: shelfwise[isbn],
    preview,
  });
  if ("book" in result) books.push(result.book);
  else rejected.push(result.rejected);
}

// One canonical Open Library key per work and per author (duplicates merged), so the
// seed's upserts by key create each work and author once.
// Authors named only in their own script (村上春樹) get their Latin spelling first, so
// grouping, search and the shop all see "Haruki Murakami".
const authorRecords = new Map<string, AuthorRecord>();
const authorDir = join(RAW, "authors");
for (const file of existsSync(authorDir) ? readdirSync(authorDir) : []) {
  const record = read<AuthorRecord>(join(authorDir, file));
  if (record) authorRecords.set(file.replace(/\.json$/, ""), record);
}
const credits = applyCreditFixes(books);
const romanized = romanizeAuthors(credits.books, authorRecords);
// Nothing in another script may reach the shop: stop here, before writing books.json.
const leftovers = nonLatinLeftovers(romanized.books);
if (leftovers.length > 0) {
  console.error(
    [
      "Titles or author names not in Latin script (run pnpm fetch:sources for author",
      "records, or add a fix to scripts/lib/credit-fixes.ts):",
      ...leftovers.map((l) => `  ${l}`),
    ].join("\n"),
  );
  process.exit(1);
}
const grouped = groupCatalog(romanized.books);
// Awards from Wikidata (`pnpm fetch:awards`); none when it hasn't been fetched.
const awardsFile = join(DATA, "raw", "wikidata", "awards.json");
const awardRows = existsSync(awardsFile)
  ? (JSON.parse(readFileSync(awardsFile, "utf8")) as { rows: AwardRow[] }).rows
  : [];
// Author portraits (`pnpm fetch:author-photos`); none when it hasn't been fetched.
const photosFile = join(DATA, "raw", "wikidata", "author-photos.json");
const photoData = existsSync(photosFile)
  ? (JSON.parse(readFileSync(photosFile, "utf8")) as { rows: PhotoRow[]; pages: CommonsPage[] })
  : { rows: [], pages: [] };
const authorPhotos = photosByAuthor(photoData.rows, photoData.pages);
const catalog = withAuthorPhotos(
  withAwards(trim(grouped.books), awardsFromRows(awardRows), grouped.merged.works),
  authorPhotos,
);
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "books.json"), `${JSON.stringify(catalog, null, 2)}\n`);
writeFileSync(join(OUT, "rejected.json"), `${JSON.stringify(rejected, null, 2)}\n`);
writeFileSync(
  join(OUT, "report.md"),
  normalizeReport({
    date: new Date().toISOString().slice(0, 10),
    read: books.length + rejected.length,
    catalog,
    rejected,
  }),
);

console.log(`Editions read: ${books.length + rejected.length}`);
console.log(
  `Valid: ${books.length}${catalog.length < books.length ? ` (trimmed to ${catalog.length})` : ""}`,
);
console.log(`Rejected: ${rejected.length}, by reason (an edition can have several):`);
console.log(
  count(
    rejected.flatMap((r) => r.reasons),
    (reason) => reason.replace(/ \(.*\)$/, ""),
  ),
);
console.log(
  "Catalog by language:",
  count(catalog, (b) => b.language),
);
console.log(
  "Catalog by format:",
  count(catalog, (b) => b.format),
);
console.log(
  "Catalog by genre:",
  count(catalog, (b) => b.genre),
);
console.log(
  "Descriptions:",
  count(catalog, (b) => b.descriptionSource),
);
console.log(`Without a cover (fallback): ${catalog.filter((b) => !b.coverId).length}`);
console.log(
  awardRows.length
    ? `With awards or nominations (Wikidata): ${catalog.filter((b) => b.work.awards.length).length}`
    : "Awards: none (run pnpm fetch:awards)",
);
console.log(
  photoData.rows.length
    ? `Authors with a licensed photo (Commons): ${authorPhotos.size}`
    : "Author photos: none (run pnpm fetch:author-photos)",
);
console.log(
  `Works: ${grouped.works.length} (${grouped.works.filter((w) => w.isbns.length > 1).length} with several editions); ` +
    `authors: ${grouped.authors.length}`,
);
for (const isbn of credits.fixed) console.log(`  credits fixed by hand: ${isbn}`);
for (const [from, to] of romanized.renamed) console.log(`  author name ${from} → ${to}`);
for (const merge of [...grouped.merged.authors, ...grouped.merged.works]) {
  console.log(`  merged duplicate ${merge.name}: ${merge.from.join(", ")} → ${merge.into}`);
}
console.log(`\nWrote ${join(OUT, "books.json")}, rejected.json and report.md`);

if (catalog.length < CATALOG_SIZE.min) {
  console.error(
    `\nOnly ${catalog.length} books, below the minimum of ${CATALOG_SIZE.min}. Fetch more ` +
      "(RESULTS_PER_SUBJECT in scripts/catalog-plan.ts) or write Shelfwise descriptions (pnpm descriptions:todo).",
  );
  process.exit(1);
}
