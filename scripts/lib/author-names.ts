// Latin-script author names (CHECKLIST 8.2). Pure.
//
// Open Library sometimes names an author only in their own script: 村上春樹 for Haruki
// Murakami, Александр Солженицын for Solzhenitsyn. An English/German shop must show and
// find them as "Haruki Murakami", so names without Latin letters are replaced by a clean
// Latin spelling from the author record (personal_name, alternate_names).

/** The author record fields fetched for such names (fetch-sources step 4). */
export interface AuthorRecord {
  name?: string;
  personal_name?: string;
  alternate_names?: string[];
}

/** Any letter outside the Latin script (Han, Cyrillic, Hangul, Kana…). */
export function hasNonLatinLetters(name: string): boolean {
  // Common and Inherited cover shared marks like the ʻ in "Yaʻel": not another script.
  return [...name].some(
    (char) =>
      /\p{L}/u.test(char) && !/\p{Script=Latin}|\p{Script=Common}|\p{Script=Inherited}/u.test(char),
  );
}

/** Library-transliteration marks (Zami͡atin, Evgeniĭ): fine in a catalog record, odd on a shop. */
// Breve (Evgeniĭ) and the combining ties of ALA-LC romanization (Solzhenit͡s︡yn). Written
// as escapes: the raw characters are invisible and easy to break.
const TRANSLITERATION_MARKS = new RegExp("[\\u0306\\u0360\\u0361\\ufe20-\\ufe2f]");
const hasTransliterationMarks = (name: string) => TRANSLITERATION_MARKS.test(name.normalize("NFD"));

/** "Murakami, Haruki" → "Haruki Murakami"; "Alexander SOLZHENITSYN" → "Alexander Solzhenitsyn". */
function tidy(name: string): string {
  const flipped = /^[^,]+,\s*[^,]+$/.test(name) ? name.split(/,\s*/).reverse().join(" ") : name;
  return flipped
    .split(/\s+/)
    .map((word) =>
      word.length > 1 && word === word.toUpperCase() ? word[0] + word.slice(1).toLowerCase() : word,
    )
    .join(" ")
    .trim();
}

/** Usable as shown: Latin letters only, no transliteration marks, no dates or slashes. */
const isClean = (name: string) =>
  name !== "" &&
  !hasNonLatinLetters(name) &&
  !hasTransliterationMarks(name) &&
  !/[\d/;]/.test(name);

/**
 * The name to show and search. Unchanged when it already has no non-Latin letters.
 * Otherwise, the first clean Latin spelling of: a bracketed one in the name itself
 * ("孙武 (Sun Tzu)"), the record's personal_name, then its alternate_names. Null when
 * there is none (the caller keeps the original).
 */
export function latinName(name: string, record?: AuthorRecord | null): string | null {
  if (!hasNonLatinLetters(name)) return name;
  const bracketed = name.match(/\(([^)]+)\)/)?.[1];
  const candidates = [bracketed, record?.personal_name, ...(record?.alternate_names ?? [])];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const tidied = tidy(candidate);
    if (isClean(tidied)) return tidied;
  }
  return null;
}

/**
 * Every author credit with a Latin-script name, using the fetched records (keyed by
 * Open Library key, "OL382524A"). A name with no Latin spelling anywhere is kept as is.
 */
export function romanizeAuthors<
  T extends { authors: { name: string; openLibraryKey: string | null }[] },
>(
  books: readonly T[],
  records: ReadonlyMap<string, AuthorRecord>,
): { books: T[]; renamed: Map<string, string> } {
  const renamed = new Map<string, string>();
  const out = books.map((book) => ({
    ...book,
    authors: book.authors.map((author) => {
      const record = author.openLibraryKey ? records.get(author.openLibraryKey) : undefined;
      const name = latinName(author.name, record) ?? author.name;
      if (name !== author.name) renamed.set(author.name, name);
      return { ...author, name };
    }),
  }));
  return { books: out, renamed };
}

/**
 * English or German editions still showing a title or an author name in another script
 * after the fixes and romanization: a book the shop would show as 村上春樹 or Мы.
 */
export function nonLatinLeftovers(
  books: readonly { isbn: string; title: string; authors: readonly { name: string }[] }[],
): string[] {
  return books.flatMap((b) => [
    ...(hasNonLatinLetters(b.title) ? [`${b.isbn}: title "${b.title}"`] : []),
    ...b.authors
      .filter((a) => hasNonLatinLetters(a.name))
      .map((a) => `${b.isbn}: author "${a.name}"`),
  ]);
}
