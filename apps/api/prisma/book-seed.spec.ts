import { type BookSeed, bookSeedSchema } from "@shelfwise/shared";

/**
 * The contract every seeded book must meet (CHECKLIST 8.1): title, ≥1 author,
 * description, genre, subjects, ISBN, format, pages, language, year, publisher, price,
 * stock; a cover id or the generated fallback.
 */
const valid: BookSeed = {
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

const errorsFor = (book: unknown) => {
  const result = bookSeedSchema.safeParse(book);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};

describe("bookSeedSchema", () => {
  it("accepts a complete book", () => {
    expect(errorsFor(valid)).toEqual([]);
  });

  it("accepts a book without a cover (the shop draws the fallback)", () => {
    expect(errorsFor({ ...valid, coverId: null })).toEqual([]);
  });

  it.each([
    "isbn",
    "title",
    "authors",
    "description",
    "descriptionSource",
    "genre",
    "tags",
    "format",
    "pages",
    "language",
    "publishedYear",
    "publisher",
    "priceCents",
    "stock",
    "coverId",
  ] as const)("rejects a book without %s", (field) => {
    const { [field]: _, ...book } = valid;
    expect(errorsFor(book)).toContain(field);
  });

  it.each([
    ["title", "  "],
    ["description", ""],
    ["publisher", ""],
    ["authors", []],
    ["tags", []],
    ["tags", ["japan", "japan"]],
    ["tags", ["Japan"]],
    ["pages", 0],
    ["priceCents", 0],
    ["stock", -1],
    ["language", "fr"],
    ["format", "MASS_MARKET"],
    ["isbn", "9780099448823"],
    ["isbn", "0099448823"],
    ["genre", "Mystery & Crime"],
  ] as const)("rejects %s = %j", (field, value) => {
    expect(errorsFor({ ...valid, [field]: value }).some((path) => path.startsWith(field))).toBe(
      true,
    );
  });

  it("needs someone credited as AUTHOR, not only a translator", () => {
    expect(
      errorsFor({
        ...valid,
        authors: [{ name: "Jay Rubin", openLibraryKey: null, role: "TRANSLATOR" }],
      }),
    ).toEqual(["authors"]);
  });
});
