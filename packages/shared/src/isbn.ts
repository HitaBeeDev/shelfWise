/*
 * ISBN helpers (pure): the seed pipeline, the API's ISBN lookup and the book form all
 * read ISBNs the same way.
 */

/** Digits only (and a trailing X for ISBN-10), uppercase: "3-423-71758-0" → "3423717580". */
export function cleanIsbn(raw: string): string {
  return raw.replace(/[^0-9Xx]/g, "").toUpperCase();
}

/** True for a 13-digit ISBN starting 978/979 with a valid check digit. */
export function isValidIsbn13(isbn: string): boolean {
  if (!/^97[89]\d{10}$/.test(isbn)) return false;
  const sum = [...isbn.slice(0, 12)].reduce(
    (acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3),
    0,
  );
  return (10 - (sum % 10)) % 10 === Number(isbn[12]);
}

/** True for a 10-character ISBN with a valid check digit (X = 10, last position only). */
export function isValidIsbn10(isbn: string): boolean {
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;
  const sum = [...isbn].reduce((acc, c, i) => acc + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
  return sum % 11 === 0;
}

/** ISBN-10 → ISBN-13: prefix 978, drop the old check digit, compute the new one. */
export function isbn10To13(isbn10: string): string {
  const body = `978${isbn10.slice(0, 9)}`;
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return `${body}${(10 - (sum % 10)) % 10}`;
}

/**
 * The one ISBN-13 to use for an edition, from the mixed list Open Library returns
 * (ISBN-10s and -13s, sometimes with hyphens or junk). A valid ISBN-13 wins; otherwise
 * the first valid ISBN-10 is converted. Null when there is none.
 */
export function pickIsbn13(raw: readonly string[] = []): string | null {
  const cleaned = raw.map(cleanIsbn);
  const isbn13 = cleaned.find(isValidIsbn13);
  if (isbn13) return isbn13;
  const isbn10 = cleaned.find(isValidIsbn10);
  return isbn10 ? isbn10To13(isbn10) : null;
}

/**
 * The ISBN-13 a search query is, or null. The whole query must be one valid ISBN-10 or
 * -13, with or without hyphens or spaces, optionally after "ISBN" ("ISBN 3-257-22953-4",
 * "978-0-261-10221-7"). A number with a wrong check digit isn't an ISBN: it falls through
 * to ordinary search.
 */
export function isbnFromQuery(query: string): string | null {
  const rest = query.trim().replace(/^isbn(?:-1[03])?:?\s*/i, "");
  if (!/^[\d\s-]+[\dXx]$/.test(rest)) return null;
  const isbn = cleanIsbn(rest);
  if (isValidIsbn13(isbn)) return isbn;
  return isValidIsbn10(isbn) ? isbn10To13(isbn) : null;
}
