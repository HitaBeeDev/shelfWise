// Lists the editions that have no usable Open Library description and no checked
// Shelfwise one yet (including those shown with a cut-off or foreign-language text), with the metadata a description may be written from.
//
//   pnpm descriptions:todo
//
// Writes data/raw/descriptions-todo.json (gitignored) and prints the counts. Work through
// the list (docs/DATA_SOURCES.md "Descriptions"): draft from the metadata only, read it,
// then add it to data/shelfwise-descriptions.json with "checked": true. Run fetch:sources
// first so work descriptions are cached, or the list is longer than it needs to be.
//
// Only editions that could become books are listed (a page count, English or German),
// so no time goes into describing an ebook or a French edition the normalizer drops.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  type OpenLibraryText,
  resolveDescription,
  type ShelfwiseDescription,
} from "./lib/descriptions.ts";

const DATA = join(import.meta.dirname, "..", "data");
const RAW = join(DATA, "raw", "openlibrary");

interface EditionDetails {
  title?: string;
  subtitle?: string;
  authors?: { name: string }[];
  number_of_pages?: number;
  languages?: { key: string }[];
  publishers?: string[];
  publish_date?: string;
  subjects?: string[];
  description?: OpenLibraryText;
  works?: { key: string }[];
}

const body = <T>(file: string): T | null =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { body: T | null }).body : null;

const shelfwise = JSON.parse(
  readFileSync(join(DATA, "shelfwise-descriptions.json"), "utf8"),
) as Record<string, ShelfwiseDescription>;

const counts = {
  editions: 0,
  candidates: 0,
  openLibrary: 0,
  shelfwise: 0,
  todo: 0,
  worksMissing: 0,
};
const todo: Record<string, unknown>[] = [];

for (const file of readdirSync(join(RAW, "editions"))) {
  counts.editions++;
  const isbn = file.replace(/\.json$/, "");
  const details = body<{ details?: EditionDetails }>(join(RAW, "editions", file))?.details;
  const languages = (details?.languages ?? []).map((l) => l.key.split("/").pop());
  if (!details?.number_of_pages || !languages.some((l) => l === "eng" || l === "ger")) continue;
  counts.candidates++;

  const workKey = details.works?.[0]?.key;
  const workFile = workKey ? join(RAW, "works", `${workKey.split("/").pop()}.json`) : null;
  if (workFile && !existsSync(workFile)) counts.worksMissing++;
  const work = workFile ? body<{ description?: OpenLibraryText }>(workFile) : null;

  const result = resolveDescription({
    edition: details.description,
    work: work?.description,
    shelfwise: shelfwise[isbn],
  });
  if ("description" in result && !result.flawed) {
    counts[result.descriptionSource === "SHELFWISE" ? "shelfwise" : "openLibrary"]++;
    continue;
  }
  counts.todo++;
  todo.push({
    isbn,
    title: details.title,
    subtitle: details.subtitle ?? null,
    authors: (details.authors ?? []).map((a) => a.name),
    language: languages.includes("ger") ? "de" : "en",
    pages: details.number_of_pages,
    publisher: details.publishers?.[0] ?? null,
    published: details.publish_date ?? null,
    subjects: details.subjects ?? [],
    draftInShelfwiseFile: isbn in shelfwise,
    // Shown for now (better than dropping the book), but cut off or in a third language.
    flawedOpenLibraryText: "description" in result ? result.description.slice(0, 200) : null,
  });
}

writeFileSync(join(DATA, "raw", "descriptions-todo.json"), `${JSON.stringify(todo, null, 2)}\n`);
console.log(counts);
if (counts.worksMissing > 0) {
  console.log(
    `${counts.worksMissing} edition(s) whose work isn't fetched yet: run fetch:sources for a shorter list.`,
  );
}
console.log(`${counts.todo} edition(s) need a description: data/raw/descriptions-todo.json`);
