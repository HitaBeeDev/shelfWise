/**
 * The contract every seeded book must meet: title, ≥1 author,
 * description, genre, subjects, ISBN, format, pages, language, year, publisher, price,
 * stock; a cover id or the generated fallback.
 */
import { errorsFor, valid } from "./book-seed.fixture.ts";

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
