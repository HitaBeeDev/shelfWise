import { type BookInput } from "@shelfwise/shared";

import { testIsbn } from "./setup/isbn.js";

export function adminBookInput(key: string, genreId: string) {
  const bookInput = (authorId: string, overrides: Partial<BookInput> = {}): BookInput => ({
    isbn: testIsbn(),
    work: { title: `${key} work` },
    title: `${key} Lächeln`,
    subtitle: null,
    description: "Admin test fixture",
    authors: [{ authorId, role: "AUTHOR" }],
    format: "PAPERBACK",
    pages: 200,
    language: "de",
    publishedYear: 2001,
    publisher: "Test",
    genreId,
    tags: ["test"],
    priceCents: 1200,
    stock: 3,
    lowStockThreshold: 1,
    isActive: true,
    outOfPrint: false,
    coverId: null,
    editionFeatures: [],
    dimensions: null,
    weightGrams: null,
    readingAgeMin: null,
    editorialReviews: [],
    customCover: null,
    ...overrides,
  });

  return { bookInput };
}
