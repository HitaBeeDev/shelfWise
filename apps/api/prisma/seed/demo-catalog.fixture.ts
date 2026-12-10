import { type BookSeed } from "@shelfwise/shared";

const book = (isbn: string, priceCents: number, extra: Partial<BookSeed> = {}): BookSeed =>
  ({
    genre: "mystery",
    language: "en",
    ...extra,
    isbn,
    title: `Book ${isbn}`,
    authors: [{ name: "A. Writer", openLibraryKey: null, role: "AUTHOR" }],
    format: "PAPERBACK",
    priceCents,
  }) as BookSeed;

export const books = Array.from({ length: 20 }, (_, i) =>
  book(String(9780000000000 + i), 800 + i * 37, {
    language: i % 3 === 0 ? "de" : "en",
    genre: i % 2 === 0 ? "history" : "mystery",
  }),
);
export const today = new Date("2026-11-03T10:00:00Z");
