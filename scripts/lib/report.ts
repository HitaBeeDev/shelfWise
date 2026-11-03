// The human-readable normalize report (data/raw/normalized/report.md). Pure.
//
// Open Library data is messy (CHECKLIST 8.2): the report shows, after every run, what
// was dropped and why, with examples to open in Open Library, so the rules can be
// tuned with evidence instead of guesses. rejected.json keeps the full list.

import type { BookSeed } from "@shelfwise/shared";

export interface Rejection {
  isbn: string;
  title: string;
  reasons: string[];
}

/** "no paperback/hardcover format (ebook)" → "no paperback/hardcover format". */
export const reasonKind = (reason: string) =>
  reason.replace(/ \(.*\)$/, "").replace(/ of \d+$/, "");

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

function table(rows: [string, number][]): string {
  return ["| | Count |", "| --- | ---: |", ...rows.map(([k, v]) => `| ${cell(k)} | ${v} |`)].join(
    "\n",
  );
}

function tally<T>(items: readonly T[], key: (item: T) => string): [string, number][] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function normalizeReport(input: {
  date: string;
  read: number;
  catalog: readonly BookSeed[];
  rejected: readonly Rejection[];
  examples?: number;
}): string {
  const { date, read, catalog, rejected, examples = 5 } = input;
  const reasons = rejected.flatMap((r) => r.reasons.map((reason) => ({ ...r, reason })));
  const kinds = tally(reasons, (r) => reasonKind(r.reason));

  const sections = kinds.map(([kind, total]) => {
    const rows = reasons
      .filter((r) => reasonKind(r.reason) === kind)
      .slice(0, examples)
      .map(
        (r) =>
          `- [${r.isbn}](https://openlibrary.org/isbn/${r.isbn}) ${cell(r.title) || "(no title)"}: ${cell(r.reason)}`,
      );
    return [`### ${kind} (${total})`, "", ...rows].join("\n");
  });

  const only = tally(
    rejected.filter((r) => r.reasons.length === 1),
    (r) => reasonKind(r.reasons[0]!),
  );

  return `${[
    `# Normalize report (${date})`,
    "",
    `${read} editions read → **${catalog.length} books**, ${rejected.length} rejected.`,
    "",
    "## Catalog",
    "",
    table([
      ...tally(catalog, (b) => `language: ${b.language}`),
      ...tally(catalog, (b) => `format: ${b.format}`),
      ...tally(catalog, (b) => `description: ${b.descriptionSource}`),
      ["without a cover (fallback)", catalog.filter((b) => !b.coverId).length],
    ]),
    "",
    "### By genre",
    "",
    table(tally(catalog, (b) => b.genre)),
    "",
    "## Rejections",
    "",
    "An edition can have several reasons.",
    "",
    table(kinds),
    "",
    "**Fixing one thing would rescue** (editions rejected for that reason only):",
    "",
    table(only),
    "",
    `## Examples (first ${examples} per reason)`,
    "",
    ...sections.flatMap((section) => [section, ""]),
  ].join("\n")}`;
}
