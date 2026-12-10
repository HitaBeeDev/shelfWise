import type { BookInput } from "@shelfwise/shared";

export const AUTHOR = "0190a000-0000-7000-8000-000000000001";
export const GENRE = "0190a000-0000-7000-8000-000000000002";
export const WORK = "0190a000-0000-7000-8000-000000000003";

export const input: BookInput = {
  isbn: "9780000000002",
  work: { id: WORK },
  title: "Naokos Lächeln",
  subtitle: null,
  description: "A description.",
  authors: [{ authorId: AUTHOR, role: "AUTHOR" }],
  format: "PAPERBACK",
  pages: 300,
  language: "de",
  publishedYear: 2001,
  publisher: "P",
  genreId: GENRE,
  tags: [],
  priceCents: 1200,
  stock: 3,
  lowStockThreshold: 2,
  isActive: true,
  outOfPrint: false,
  editionFeatures: [],
  dimensions: null,
  weightGrams: null,
  readingAgeMin: null,
  editorialReviews: [],
  coverId: null,
  customCover: null,
};

/** The field errors of a form 400 or 409. */
export const fieldErrors = (error: unknown) =>
  (error as { getResponse(): { details: { fieldErrors: Record<string, string[]> } } }).getResponse()
    .details.fieldErrors;
