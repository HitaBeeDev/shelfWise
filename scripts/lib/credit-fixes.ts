import type { BookSeed } from "@shelfwise/shared";

interface CreditFix {
  authors?: BookSeed["authors"];
  title?: string;
  subtitle?: string;
  /** Why the source is wrong, so the fix can be checked again later. */
  reason: string;
}

/**
 * Hand corrections for credits and titles Open Library gets wrong, by ISBN-13. Kept small
 * and explained: anything that can be fixed by a rule belongs in normalize-edition.ts.
 */
export const CREDIT_FIXES: Readonly<Record<string, CreditFix>> = {
  "9780140185850": {
    title: "We",
    reason:
      "Penguin Modern Classics' English translation of Zamyatin's novel: the edition record " +
      "carries the Russian original title (Мы), so the shop showed a Cyrillic title on an " +
      "English book. The work keeps Мы as its original title.",
  },
  "9780582777316": {
    authors: [{ name: "George Orwell", openLibraryKey: "OL118077A", role: "AUTHOR" }],
    subtitle: "Retold by Michael Dean",
    reason:
      "A Pearson graded reader (work OL11326416W, '1984 (adaptation)'): Open Library credits " +
      "only the adapter, so the shop showed 1984 by Michael Dean. There is no ADAPTER role, " +
      "so the adapter goes in the subtitle.",
  },
  "9783442355419": {
    authors: [
      { name: "Tim F. LaHaye", openLibraryKey: "OL22047A", role: "AUTHOR" },
      { name: "Jerry B. Jenkins", openLibraryKey: "OL32403A", role: "AUTHOR" },
    ],
    reason:
      "Apollyon (Left Behind 5) is co-written, but the edition record lists no authors and " +
      "the work fallback keeps only the first name (normalize-edition.ts authorsOf).",
  },
  "9783785709207": {
    authors: [
      { name: "Hubert Reeves", openLibraryKey: "OL298711A", role: "AUTHOR" },
      { name: "Joël de Rosnay", openLibraryKey: "OL487064A", role: "AUTHOR" },
      { name: "Yves Coppens", openLibraryKey: "OL60264A", role: "AUTHOR" },
      { name: "Dominique Simonnet", openLibraryKey: null, role: "AUTHOR" },
    ],
    reason:
      "Die schönste Geschichte der Welt: the cover names four authors, the three scientists " +
      "and Dominique Simonnet, who led the conversations; Open Library lists only the " +
      "three and has no record for him (so no key).",
  },
};

/** The books with their credit fixes applied (others untouched), and which ISBNs changed. */
export function applyCreditFixes(
  books: readonly BookSeed[],
  fixes: Readonly<Record<string, CreditFix>> = CREDIT_FIXES,
): { books: BookSeed[]; fixed: string[] } {
  const fixed: string[] = [];
  const out = books.map((book) => {
    const fix = fixes[book.isbn];
    if (!fix) return book;
    fixed.push(book.isbn);
    return {
      ...book,
      ...(fix.authors !== undefined && { authors: fix.authors }),
      ...(fix.title !== undefined && { title: fix.title }),
      ...(fix.subtitle !== undefined && { subtitle: fix.subtitle }),
    };
  });
  return { books: out, fixed };
}
