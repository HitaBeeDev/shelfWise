import { type ShelfImportRow, shelfImportRowSchema } from "@shelfwise/shared";

import { fromCell } from "./from-cell";
import { headerKey } from "./header-key";
import { parseCsv } from "./parse-csv";
import { HEADER_ALIASES, NO_COLUMNS } from "./shelf-import.constants";
import type { ImportProblem } from "./shelf-import.types";
import { shelfRowCandidate } from "./shelf-row-candidate";

/**
 * Values that don't fit are dropped rather than failing the row; rows still invalid are
 * reported by line.
 */
export function readShelfCsv(text: string): { rows: ShelfImportRow[]; problems: ImportProblem[] } {
  const [header, ...body] = parseCsv(text);
  if (!header) return { rows: [], problems: [{ line: 1, message: "The file is empty." }] };
  const index = new Map(header.map((h, i) => [headerKey(h), i]));
  // A column by its Goodreads name, or one of the names other tools and spreadsheets use.
  const col = (name: string) =>
    [name, ...(HEADER_ALIASES[name] ?? [])]
      .map((n) => index.get(headerKey(n)))
      .find((i) => i !== undefined);
  if (col("Title") === undefined || col("Author") === undefined) {
    return { rows: [], problems: [{ line: 1, message: NO_COLUMNS }] };
  }
  const rows: ShelfImportRow[] = [];
  const problems: ImportProblem[] = [];
  body.forEach((cells, i) => {
    const candidate = shelfRowCandidate((name) => {
      const at = col(name);
      return at === undefined ? "" : fromCell(cells[at] ?? "");
    });
    const parsed = shelfImportRowSchema.safeParse(candidate);
    if (parsed.success) rows.push(candidate);
    else problems.push({ line: i + 2, message: parsed.error.issues[0]?.message ?? "Not readable" });
  });
  return { rows, problems };
}
