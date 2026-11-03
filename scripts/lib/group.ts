// Groups editions into works and deduplicates authors (CHECKLIST 8.2). Pure.
//
// The seed upserts works and authors by Open Library key, so every book must agree on
// them. Open Library is a wiki with duplicate records: one author under several keys
// (Stephen King had 3), one work under two keys (Pride and Prejudice). This picks one
// canonical key per person and per work and rewrites the books to use it.

import type { BookSeed, BookSeedAuthor } from "@shelfwise/shared";

/** "J. R. R. Tolkien" and "J.R.R. Tolkien" → "jrrtolkien"; keeps non-Latin letters. */
export function nameKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/** "OL19981A" → 19981, to prefer the oldest (usually the most complete) record. */
const keyNumber = (key: string) => Number(key.replace(/\D/g, ""));

/** Most frequent value; ties broken by `tie` (smaller wins). */
function mostCommon<T>(values: readonly T[], tie: (a: T, b: T) => number): T {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || tie(a[0], b[0]))[0]![0];
}

const byKeyNumber = (a: string, b: string) => keyNumber(a) - keyNumber(b);
const byText = (a: string, b: string) => a.localeCompare(b);

export interface Merge {
  name: string;
  into: string;
  from: string[];
}

export interface Grouped {
  books: BookSeed[];
  works: { openLibraryKey: string | null; title: string; isbns: string[] }[];
  authors: { openLibraryKey: string | null; name: string; isbns: string[] }[];
  merged: { authors: Merge[]; works: Merge[] };
}

export function groupCatalog(input: readonly BookSeed[]): Grouped {
  /* ── Authors: one key and one spelling per person ───────────────────── */
  const credits = input.flatMap((book) => book.authors);
  const byName = new Map<string, BookSeedAuthor[]>();
  for (const credit of credits) {
    const key = nameKey(credit.name);
    byName.set(key, [...(byName.get(key) ?? []), credit]);
  }
  const canonicalAuthor = new Map<string, { name: string; openLibraryKey: string | null }>();
  const authorMerges: Merge[] = [];
  for (const [key, group] of byName) {
    const keys = group.map((c) => c.openLibraryKey).filter((k): k is string => k !== null);
    const openLibraryKey = keys.length > 0 ? mostCommon(keys, byKeyNumber) : null;
    // Spelling: the most used one, whitespace collapsed ("Patti  Smith" → "Patti Smith").
    const name = mostCommon(
      group.map((c) => c.name.replace(/\s+/g, " ").trim()),
      byText,
    );
    canonicalAuthor.set(key, { name, openLibraryKey });
    const others = [...new Set(keys)].filter((k) => k !== openLibraryKey).sort(byKeyNumber);
    if (openLibraryKey && others.length > 0) {
      authorMerges.push({ name, into: openLibraryKey, from: others });
    }
  }

  const withAuthors = input.map((book) => {
    const seen = new Set<string>();
    const authors = book.authors.flatMap((credit) => {
      const canonical = canonicalAuthor.get(nameKey(credit.name))!;
      // The same person twice in one role (two duplicate records) → once.
      const id = `${canonical.openLibraryKey ?? nameKey(credit.name)}|${credit.role}`;
      if (seen.has(id)) return [];
      seen.add(id);
      return [{ ...credit, ...canonical }];
    });
    return { ...book, authors };
  });

  /* ── Works: same Open Library key, or same title + first author ─────── */
  // Union-find over editions: two editions are one work if they share a work key, or
  // share a title and first author (duplicate work records, e.g. Pride and Prejudice).
  const parent = withAuthors.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  const union = (a: number, b: number) => {
    parent[find(a)] = find(b);
  };
  const firstSeen = new Map<string, number>();
  withAuthors.forEach((book, i) => {
    const author = book.authors.find((a) => a.role === "AUTHOR") ?? book.authors[0]!;
    const links = [
      book.work.openLibraryKey ? `key:${book.work.openLibraryKey}` : null,
      `title:${nameKey(book.work.title)}|${author.openLibraryKey ?? nameKey(author.name)}`,
    ];
    for (const link of links) {
      if (!link) continue;
      const seen = firstSeen.get(link);
      if (seen === undefined) firstSeen.set(link, i);
      else union(i, seen);
    }
  });
  const workId = (book: BookSeed) => String(find(withAuthors.indexOf(book)));
  const byWork = new Map<string, BookSeed[]>();
  for (const book of withAuthors) {
    byWork.set(workId(book), [...(byWork.get(workId(book)) ?? []), book]);
  }

  const canonicalWork = new Map<string, BookSeed["work"]>();
  const workMerges: Merge[] = [];
  for (const [id, group] of byWork) {
    const keys = group.map((b) => b.work.openLibraryKey).filter((k): k is string => k !== null);
    const openLibraryKey = keys.length > 0 ? mostCommon(keys, byKeyNumber) : null;
    const source = group.find((b) => b.work.openLibraryKey === openLibraryKey) ?? group[0]!;
    const years = group
      .map((b) => b.work.firstPublishedYear)
      .filter((y): y is number => y !== null);
    canonicalWork.set(id, {
      title: source.work.title,
      openLibraryKey,
      // The earliest year any duplicate record knows.
      firstPublishedYear: years.length > 0 ? Math.min(...years) : null,
    });
    const others = [...new Set(keys)].filter((k) => k !== openLibraryKey).sort(byKeyNumber);
    if (openLibraryKey && others.length > 0) {
      workMerges.push({ name: source.work.title, into: openLibraryKey, from: others });
    }
  }

  const books = withAuthors.map((book) => ({
    ...book,
    work: canonicalWork.get(workId(book))!,
  }));

  const works = [...byWork].map(([id, group]) => ({
    ...canonicalWork.get(id)!,
    isbns: group.map((b) => b.isbn).sort(),
  }));
  const authorIsbns = new Map<string, string[]>();
  for (const book of books) {
    for (const author of book.authors) {
      const key = nameKey(author.name);
      authorIsbns.set(key, [...(authorIsbns.get(key) ?? []), book.isbn]);
    }
  }
  const authors = [...canonicalAuthor].map(([key, author]) => ({
    ...author,
    isbns: [...new Set(authorIsbns.get(key) ?? [])].sort(),
  }));

  return {
    books,
    works: works.map(({ openLibraryKey, title, isbns }) => ({ openLibraryKey, title, isbns })),
    authors,
    merged: { authors: authorMerges, works: workMerges },
  };
}
