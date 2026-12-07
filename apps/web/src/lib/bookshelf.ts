import {
  SHELF_STATUSES,
  type ShelfEntry,
  type ShelfImportRow,
  shelfImportRowSchema,
  type ShelfStatus,
} from "@shelfwise/shared";

/*
 * ★ Bookshelf helpers (CHECKLIST 25.6), pure: CSV in and out (our format is Goodreads'
 * export columns, so a Goodreads export imports as is and ours opens in Goodreads-aware
 * tools), reading history, goal progress, filters.
 */

/* ── CSV (RFC 4180) ─────────────────────────────────────────────────────── */

/** Rows of cells. Quotes, doubled quotes, commas and line breaks in quotes, CRLF, a BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/**
 * A cell that a spreadsheet would run as a formula (=, +, -, @) gets a leading
 * apostrophe; `fromCell` takes it off again on import, so the round trip is exact.
 */
const FORMULA = /^[=+\-@\t\r]/;
function toCell(value: string): string {
  const safe = FORMULA.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
function fromCell(value: string): string {
  const v = value.trim();
  return v.startsWith("'") && FORMULA.test(v.slice(1)) ? v.slice(1) : v;
}
/**
 * Goodreads writes ISBNs as ="0307265439" so spreadsheets keep the leading zero; the CSV
 * reader has already taken the quotes off, leaving =0307265439.
 */
const isbnCell = (value: string) => value.replace(/^="?|"$/g, "");

/* ── Export ─────────────────────────────────────────────────────────────── */

const EXCLUSIVE: Record<ShelfStatus, string> = {
  WANT_TO_READ: "to-read",
  READING: "currently-reading",
  READ: "read",
};
const HEADER = [
  "Title",
  "Author",
  "ISBN13",
  "My Rating",
  "Number of Pages",
  "Date Started",
  "Date Read",
  "Date Added",
  "Bookshelves",
  "Exclusive Shelf",
  "Private Notes",
  "Owned Copies",
  "Current Page",
] as const;

/** Goodreads writes dates as 2024/05/01. */
const slashDate = (d: string | null) => (d ? d.replaceAll("-", "/") : "");

/** The whole shelf as CSV, in Goodreads' column names (plus Date Started, Current Page). */
export function shelfToCsv(entries: ShelfEntry[]): string {
  const lines = entries.map((e) => [
    e.title,
    e.author,
    e.isbn ?? "",
    String(e.rating ?? 0),
    e.pages === null ? "" : String(e.pages),
    slashDate(e.startedOn),
    slashDate(e.finishedOn),
    slashDate(e.addedAt.slice(0, 10)),
    e.tags.join(", "),
    e.status ? EXCLUSIVE[e.status] : "",
    e.notes ?? "",
    e.owned || e.bought ? "1" : "0",
    e.currentPage === null ? "" : String(e.currentPage),
  ]);
  return [[...HEADER], ...lines].map((cells) => cells.map(toCell).join(",")).join("\r\n") + "\r\n";
}

/* ── Import ─────────────────────────────────────────────────────────────── */

export interface ImportProblem {
  /** 1-based line in the file (the header is line 1). */
  line: number;
  message: string;
}

const STATUS_BY_SHELF: Record<string, ShelfStatus> = {
  "to-read": "WANT_TO_READ",
  "want-to-read": "WANT_TO_READ",
  "currently-reading": "READING",
  reading: "READING",
  read: "READ",
};

/** `2024/05/01`, `2024-05-01` (Goodreads, ours) → `2024-05-01`; anything else → null. */
function importDate(raw: string): string | null {
  const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(raw);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}
const importInt = (raw: string) => (/^\d+$/.test(raw) ? Number(raw) : null);

/**
 * Reads our export or a Goodreads export. Columns are found by name (any order, case
 * ignored); Title and Author are required. Values that don't fit (a broken ISBN, a 0
 * rating, an odd date) are dropped rather than failing the row; rows still invalid are
 * reported by line and left out.
 */
/** What the import says when the file has no recognisable title and author columns. */
export const NO_COLUMNS =
  "No title and author columns found. The first line needs headings such as Title and Author (or book_name and author_name).";

/**
 * Headings compare loosely: case, spaces, underscores and hyphens don't matter
 * ("Book Name", "book_name" and "book-name" are one heading).
 */
const headerKey = (h: string) =>
  h
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

/**
 * Other names for the columns, from simple lists and other tools: a CSV with just a
 * book name and an author name imports too (as books from elsewhere, no status).
 */
const HEADER_ALIASES: Record<string, string[]> = {
  Title: ["Book Title", "Book Name", "Book", "Name"],
  Author: ["Author Name", "Authors", "Author l-f", "Writer", "By"],
  ISBN13: ["ISBN 13", "EAN"],
  "Number of Pages": ["Pages", "Page Count"],
  "Date Read": ["Finished", "Date Finished", "Finished On"],
  "Date Started": ["Started", "Started On"],
  "Exclusive Shelf": ["Shelf", "Status", "Read Status"],
  "My Rating": ["Rating"],
  "Private Notes": ["Notes"],
  Bookshelves: ["Tags", "Shelves"],
};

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
    const get = (name: string) => {
      const at = col(name);
      return at === undefined ? "" : fromCell(cells[at] ?? "");
    };
    const shelf = get("Exclusive Shelf").toLowerCase();
    const status = STATUS_BY_SHELF[shelf] ?? null;
    const isbn = [get("ISBN13"), get("ISBN")].map(isbnCell).find((v) => v !== "") ?? null;
    const rating = importInt(get("My Rating"));
    let startedOn = importDate(get("Date Started"));
    const finishedOn = importDate(get("Date Read"));
    if (startedOn && finishedOn && startedOn > finishedOn) startedOn = null;
    const pages = importInt(get("Number of Pages"));
    const owned = (importInt(get("Owned Copies")) ?? 0) > 0;
    const tags = get("Bookshelves")
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t !== "" && !(t.toLowerCase() in STATUS_BY_SHELF));
    const candidate = {
      title: get("Title"),
      // Goodreads: "Author" is the first author; "Author l-f" and "Additional Authors" exist too.
      author: get("Author"),
      isbn: isbn && shelfImportRowSchema.shape.isbn.safeParse(isbn).success ? isbn : null,
      pages: pages && pages > 0 && pages <= 20_000 ? pages : null,
      status,
      owned,
      startedOn,
      finishedOn,
      rating: rating && rating >= 1 && rating <= 5 ? rating : null,
      notes: get("Private Notes") || null,
      tags: tags.slice(0, 10),
    };
    const parsed = shelfImportRowSchema.safeParse(candidate);
    if (parsed.success) rows.push(candidate);
    else problems.push({ line: i + 2, message: parsed.error.issues[0]?.message ?? "Not readable" });
  });
  return { rows, problems };
}

/**
 * Splits rows into requests under the API's body limit (100 kB): an import of a few
 * thousand books goes in several calls. Each call is safe to repeat (books already on
 * the shelf are only filled in).
 */
export function importBatches<T>(rows: T[], maxBytes = 90_000): T[][] {
  const batches: T[][] = [];
  let batch: T[] = [];
  let size = 0;
  for (const row of rows) {
    const bytes = new TextEncoder().encode(JSON.stringify(row)).length + 1;
    if (batch.length > 0 && size + bytes > maxBytes) {
      batches.push(batch);
      batch = [];
      size = 0;
    }
    batch.push(row);
    size += bytes;
  }
  if (batch.length > 0) batches.push(batch);
  return batches;
}

/* ── Views ──────────────────────────────────────────────────────────────── */

export type ShelfFilter = ShelfStatus | "ALL" | "NONE";

export function filterShelf(
  entries: ShelfEntry[],
  { status, tag, query }: { status: ShelfFilter; tag: string | null; query: string },
): ShelfEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter(
    (e) =>
      (status === "ALL" || (status === "NONE" ? e.status === null : e.status === status)) &&
      (tag === null || e.tags.includes(tag)) &&
      (q === "" || `${e.title} ${e.author} ${e.isbn ?? ""}`.toLowerCase().includes(q)),
  );
}

export function countByStatus(entries: ShelfEntry[]): Record<ShelfFilter, number> {
  const counts = { ALL: entries.length, NONE: 0 } as Record<ShelfFilter, number>;
  for (const s of SHELF_STATUSES) counts[s] = 0;
  for (const e of entries) counts[e.status ?? "NONE"]++;
  return counts;
}

/** Books finished in a calendar year (status Read with a finish date in it). */
export function readInYear(entries: ShelfEntry[], year: number): number {
  const prefix = `${year}-`;
  return entries.filter((e) => e.status === "READ" && e.finishedOn?.startsWith(prefix)).length;
}

/**
 * Reading history: finished books by year, newest first, each year newest first; books
 * marked Read without a date come last.
 */
export function readingHistory(
  entries: ShelfEntry[],
): { year: number | null; entries: ShelfEntry[] }[] {
  const read = entries.filter((e) => e.status === "READ");
  const byYear = new Map<number | null, ShelfEntry[]>();
  for (const e of read) {
    const year = e.finishedOn ? Number(e.finishedOn.slice(0, 4)) : null;
    byYear.set(year, [...(byYear.get(year) ?? []), e]);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : b - a))
    .map(([year, list]) => ({
      year,
      entries: list.sort(
        (a, b) =>
          (b.finishedOn ?? "").localeCompare(a.finishedOn ?? "") || a.title.localeCompare(b.title),
      ),
    }));
}

/** Pages read as a whole percent, when both are known. */
export function progressPercent(entry: Pick<ShelfEntry, "currentPage" | "pages">): number | null {
  if (entry.currentPage === null || !entry.pages) return null;
  return Math.min(100, Math.round((entry.currentPage / entry.pages) * 100));
}
