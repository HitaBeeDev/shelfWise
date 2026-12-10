import { type BookSeed, bookSeedSchema } from "@shelfwise/shared";

/**
 * The contract every seeded book must meet: title, ≥1 author,
 * description, genre, subjects, ISBN, format, pages, language, year, publisher, price,
 * stock; a cover id or the generated fallback.
 */
export const valid: BookSeed = {
  isbn: "9780099448822",
  work: {
    title: "Norwegian Wood",
    openLibraryKey: "OL2627999W",
    firstPublishedYear: 1987,
    awards: [],
  },
  title: "Norwegian Wood",
  subtitle: null,
  authors: [
    { name: "Haruki Murakami", openLibraryKey: "OL382549A", role: "AUTHOR", photo: null },
    { name: "Jay Rubin", openLibraryKey: null, role: "TRANSLATOR", photo: null },
  ],
  description: "A Tokyo student looks back on love, loss and growing up in the late 1960s.",
  descriptionSource: "OPEN_LIBRARY",
  genre: "literary",
  tags: ["japan", "coming of age"],
  format: "PAPERBACK",
  pages: 400,
  language: "en",
  publishedYear: 2000,
  publisher: "Vintage",
  priceCents: 1299,
  stock: 12,
  coverId: 8231856,
  readOnline: null,
  editionFeatures: [],
  dimensions: null,
  weightGrams: null,
  readingAgeMin: null,
  tableOfContents: [],
};

export const errorsFor = (book: unknown) => {
  const result = bookSeedSchema.safeParse(book);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};
