// Small, pure rules the normalizer applies to Open Library data: physical format,
// language, publication year, tags, price and stock. Each is deterministic (same input,
// same output) so the seed is reproducible.

import type { BookFormat, Language } from "@shelfwise/shared";

/* ── Format ─────────────────────────────────────────────────────────────── */

/**
 * Open Library's free-text `physical_format` → our two formats. Anything else (ebook,
 * audio CD, board book, missing) is null and the edition is rejected.
 */
const FORMATS: Record<string, BookFormat> = {
  paperback: "PAPERBACK",
  "mass market paperback": "PAPERBACK",
  "trade paperback": "PAPERBACK",
  "perfect paperback": "PAPERBACK",
  "paper back": "PAPERBACK",
  papperback: "PAPERBACK", // a real typo in Open Library
  "pocket book": "PAPERBACK",
  softcover: "PAPERBACK",
  "soft cover": "PAPERBACK",
  taschenbuch: "PAPERBACK",
  broschiert: "PAPERBACK",
  kartoniert: "PAPERBACK",
  hardcover: "HARDCOVER",
  "hard cover": "HARDCOVER",
  hardback: "HARDCOVER",
  "library binding": "HARDCOVER",
  // A paperback rebound in hard covers for libraries; sold as a hardcover.
  turtleback: "HARDCOVER",
  "gebundene ausgabe": "HARDCOVER",
  gebunden: "HARDCOVER",
};

export function toFormat(physicalFormat: string | null | undefined): BookFormat | null {
  const key = (physicalFormat ?? "")
    .toLowerCase()
    .replace(/[^a-zäöü ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return FORMATS[key] ?? null;
}

/* ── Language ───────────────────────────────────────────────────────────── */

/**
 * Open Library languages ("/languages/ger" or "ger") → en / de. Every listed language
 * must be English or German: a record that also lists Estonian, Hebrew or Latin is a
 * translation, a bilingual edition we can't shelve, or a data error (the Estonian
 * Three-Body Problem lists "est, eng"). An English–German edition takes the first one.
 */
export function toLanguage(keys: readonly string[]): Language | null {
  const codes = keys.map((key) => key.split("/").pop());
  if (codes.length === 0 || codes.some((code) => code !== "eng" && code !== "ger")) return null;
  return codes[0] === "eng" ? "en" : "de";
}

/* ── Pages ──────────────────────────────────────────────────────────────── */

/**
 * The page count: `number_of_pages`, else the largest number in the free-text
 * `pagination` ("290 pages", "xvii, 312 p.", "171p" → 290, 312, 171; front-matter
 * roman numerals are ignored). Null for "p. cm." or "1 v. (unpaged)".
 */
export function toPages(
  numberOfPages: number | null | undefined,
  pagination?: string | null,
): number | null {
  if (numberOfPages && numberOfPages > 0) return numberOfPages;
  const numbers =
    (pagination ?? "")
      .match(/\d+/g)
      ?.map(Number)
      .filter((n) => n > 0) ?? [];
  return numbers.length > 0 ? Math.max(...numbers) : null;
}

/* ── Year ───────────────────────────────────────────────────────────────── */

/** "December 8, 2017" / "2003" / "März 2015" → 2017 / 2003 / 2015; "199x" → null. */
export function toYear(publishDate: string | null | undefined): number | null {
  const match = (publishDate ?? "").match(/\b(1[5-9]\d\d|20\d\d)\b/);
  return match ? Number(match[1]) : null;
}

/* ── Tags ───────────────────────────────────────────────────────────────── */

/** Subjects too generic to help search or browsing. */
const GENERIC = new Set([
  "fiction",
  "general",
  "nonfiction",
  "non-fiction",
  "roman",
  "romans",
  "literature",
  "english literature",
  "american literature",
  "german literature",
  "juvenile fiction",
  "juvenile literature",
  "large type books",
  "open library staff picks",
  "accessible book",
  "protected daisy",
  "in library",
  "reading level-grade 7",
]);

/**
 * Open Library subjects → our tags: lowercase, trimmed, deduplicated, at most `max`.
 * Drops machine tags ("[series:…]", "nyt:…", "collectionid:…"), generic labels and
 * anything over 50 characters; "Emotions, fiction" → "emotions".
 */
export function toTags(subjects: readonly string[], max = 12): string[] {
  const tags: string[] = [];
  for (const subject of subjects) {
    const tag = subject
      .toLowerCase()
      .replace(/,\s*(?:fiction|juvenile fiction|juvenile literature|roman)$/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (
      tag.length < 2 ||
      tag.length > 50 ||
      /[[\]:=]/.test(tag) ||
      GENERIC.has(tag) ||
      tags.includes(tag)
    ) {
      continue;
    }
    tags.push(tag);
    if (tags.length === max) break;
  }
  return tags;
}

/* ── Price and stock ────────────────────────────────────────────────────── */

/** Stable 32-bit hash (FNV-1a) so a given ISBN always gets the same price and stock. */
function hash(text: string, salt: string): number {
  let h = 0x811c9dc5;
  for (const char of `${salt}:${text}`) {
    h ^= char.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Every allowed price in cents: whole euros or .99, inside the range (inclusive). */
function priceSteps(minEuros: number, maxEuros: number): number[] {
  const steps: number[] = [];
  for (let euros = minEuros; euros <= maxEuros; euros++) {
    steps.push(euros * 100);
    if (euros < maxEuros) steps.push(euros * 100 + 99);
  }
  return steps;
}

const PRICES: Record<BookFormat, number[]> = {
  PAPERBACK: priceSteps(8, 15), // €8.00 … €15.00
  HARDCOVER: priceSteps(18, 30), // €18.00 … €30.00
};

/**
 * One fixed price per edition (Buchpreisbindung: no sales, no compare-at price), picked
 * deterministically from the ISBN: paperback €8–15, hardcover €18–30, ending in .00 or
 * .99. No free source has real prices.
 */
export function priceFor(isbn: string, format: BookFormat): number {
  const steps = PRICES[format];
  return steps[hash(isbn, "price") % steps.length]!;
}

/** Demo stock 0–40 from the ISBN; about 1 in 12 editions is out of stock. */
export function stockFor(isbn: string): number {
  const h = hash(isbn, "stock");
  return h % 12 === 0 ? 0 : 1 + (h % 40);
}
