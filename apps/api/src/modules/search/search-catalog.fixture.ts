import type { Edition } from "./group-by-work.js";
import type { Vocabulary } from "./spelling.js";

export const id = (n: number) => `0190a000-0000-7000-8000-${String(n).padStart(12, "0")}`;

export function edition(n: number, overrides: Partial<Edition> = {}): Edition {
  return {
    id: id(n),
    workId: id(100 + n),
    slug: `book-${n}`,
    format: "PAPERBACK",
    priceCents: 1000,
    stock: 5,
    pages: 300,
    ratingAvg: 0,
    ratingCount: 0,
    ...overrides,
  };
}

/** What the guard and summaries read back for a book. */
export function row(e: Edition, overrides: Record<string, unknown> = {}) {
  return {
    id: e.id,
    slug: e.slug,
    workId: e.workId,
    title: `Book ${e.slug}`,
    authorNames: "A",
    format: e.format,
    language: "de",
    pages: e.pages,
    priceCents: e.priceCents,
    stock: e.stock,
    isActive: true,
    publishedYear: 2000,
    coverId: null,
    ratingAvg: 0,
    ratingCount: 0,
    genre: { id: id(900), slug: "mystery", name: "Mystery", parent: null },
    genreId: id(900),
    images: [],
    authors: [],
    ...overrides,
  };
}

export const vocabularyOf = (...words: string[]): Vocabulary =>
  new Map(words.map((word) => [word, { word, freq: 1 }]));

const genre = (n: number, slug: string, name: string, bookCount = 5) => ({
  id: id(n),
  slug,
  name,
  bookCount,
  children: [],
});

/** Mystery and science fiction have books; poetry is empty. */
export const genreTree = () => [
  genre(900, "mystery", "Mystery & Crime"),
  genre(901, "science-fiction", "Science Fiction"),
  genre(902, "poetry", "Poetry", 0),
];
