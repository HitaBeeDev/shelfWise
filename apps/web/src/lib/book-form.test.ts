import { describe, expect, it } from "vitest";

import {
  bookFormSchema,
  type BookFormValues,
  EMPTY_BOOK_FORM,
  fillFromLookup,
  isbnField,
  listFields,
  parseEuros,
  parseTags,
} from "./book-form";

const valid: BookFormValues = {
  ...EMPTY_BOOK_FORM,
  isbn: "978-3-16-148410-0",
  title: "Der Winterkrimi",
  description: "Ein Mord im Schnee.",
  authors: [{ authorId: "aut_1", name: "Anna Berg", role: "AUTHOR" }],
  pages: "312",
  publishedYear: "2024",
  publisher: "Kiepenheuer",
  genreId: "gen_1",
  tags: "winter, Krimi, winter ",
  price: "12,90",
  stock: "5",
};

describe("isbnField", () => {
  it("accepts hyphens and spaces and keeps the digits", () => {
    expect(isbnField.parse("978-3-16-148410-0")).toBe("9783161484100");
    expect(isbnField.parse(" 978 3 16 148410 0 ")).toBe("9783161484100");
  });

  it("rejects a wrong check digit", () => {
    const result = isbnField.safeParse("9783161484101");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Invalid ISBN-13 check digit");
  });

  it("rejects ISBN-10 and other lengths", () => {
    expect(isbnField.safeParse("3161484100").success).toBe(false);
  });
});

describe("parseEuros", () => {
  it("reads German and English decimals", () => {
    expect(parseEuros("12,90")).toBe(1290);
    expect(parseEuros("12.9")).toBe(1290);
    expect(parseEuros("€ 24")).toBe(2400);
  });

  it("rejects anything that isn't a price", () => {
    expect(parseEuros("12,999")).toBeNull();
    expect(parseEuros("-3")).toBeNull();
    expect(parseEuros("abc")).toBeNull();
  });
});

describe("parseTags", () => {
  it("splits on commas, trims and drops duplicates and blanks", () => {
    expect(parseTags("winter, Krimi,, winter , krimi")).toEqual(["winter", "Krimi"]);
  });
});

describe("bookFormSchema", () => {
  it("turns form text into the API's BookInput", () => {
    expect(bookFormSchema.parse(valid)).toEqual({
      isbn: "9783161484100",
      work: { title: "Der Winterkrimi" },
      title: "Der Winterkrimi",
      subtitle: null,
      description: "Ein Mord im Schnee.",
      authors: [{ authorId: "aut_1", role: "AUTHOR" }],
      format: "PAPERBACK",
      pages: 312,
      language: "de",
      publishedYear: 2024,
      publisher: "Kiepenheuer",
      genreId: "gen_1",
      tags: ["winter", "Krimi"],
      priceCents: 1290,
      stock: 5,
      lowStockThreshold: 3,
      isActive: true,
      outOfPrint: false,
      coverId: null,
      customCover: null,
      editionFeatures: [],
      dimensions: null,
      weightGrams: null,
      readingAgeMin: null,
      editorialReviews: [],
    });
  });

  it("★ reads edition details: centimetres as typed, all three sizes or none (CHECKLIST 25.1)", () => {
    const filled = bookFormSchema.parse({
      ...valid,
      editionFeatures: ["largePrint", "signed"],
      heightCm: "21",
      widthCm: "13,5",
      depthCm: "2.4",
      weightGrams: "480",
      readingAgeMin: "12",
    });
    expect(filled).toMatchObject({
      editionFeatures: ["largePrint", "signed"],
      dimensions: { heightMm: 210, widthMm: 135, depthMm: 24 },
      weightGrams: 480,
      readingAgeMin: 12,
    });
    const partial = bookFormSchema.safeParse({ ...valid, heightCm: "21" });
    expect(partial.error?.issues[0]?.message).toBe(
      "Give height, width and depth, or none of them.",
    );
    const bad = bookFormSchema.safeParse({
      ...valid,
      heightCm: "21cm",
      widthCm: "13",
      depthCm: "2",
    });
    expect(bad.error?.issues[0]?.path).toEqual(["heightCm"]);
    expect(bookFormSchema.safeParse({ ...valid, readingAgeMin: "19" }).success).toBe(false);
  });

  it("★ reads review quotes: an empty link is none, a missing source or a bad link is an error on that field", () => {
    const quote = { quote: " Gripping. ", source: "Die Zeit", url: "" };
    expect(bookFormSchema.parse({ ...valid, editorialReviews: [quote] }).editorialReviews).toEqual([
      { quote: "Gripping.", source: "Die Zeit", url: null },
    ]);
    const missing = bookFormSchema.safeParse({
      ...valid,
      editorialReviews: [quote, { quote: "Wow.", source: " ", url: "zeit.de" }],
    });
    expect(missing.error?.issues.map((i) => [i.path.join("."), i.message])).toEqual([
      ["editorialReviews.1.source", "Name where it's from, e.g. Die Zeit."],
      ["editorialReviews.1.url", "Enter a full link starting with https://."],
    ]);
  });

  it("links to an existing work or keeps the current one", () => {
    expect(
      bookFormSchema.parse({ ...valid, work: { mode: "existing", id: "wrk_7", label: "X" } }).work,
    ).toEqual({ id: "wrk_7" });
    expect(bookFormSchema.parse({ ...valid, work: { mode: "keep", id: "wrk_2" } }).work).toEqual({
      id: "wrk_2",
    });
  });

  it("puts errors on the fields the admin can fix", () => {
    const result = bookFormSchema.safeParse({
      ...valid,
      authors: [],
      price: "0",
      pages: "abc",
      work: { mode: "existing", label: "" },
    });
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["authors", "price", "pages"]));
  });
});

describe("fillFromLookup", () => {
  const lookup = {
    title: "Der Winterkrimi",
    subtitle: null,
    pages: 312,
    publishedYear: 2024,
    publisher: "Kiepenheuer",
    coverId: 12345,
    authorNames: ["Anna Berg"],
    description: "Ein Mord im Schnee.",
  };

  it("fills empty fields and the cover of a new book", () => {
    expect(fillFromLookup(EMPTY_BOOK_FORM, lookup)).toEqual({
      patch: {
        title: "Der Winterkrimi",
        pages: "312",
        publishedYear: "2024",
        publisher: "Kiepenheuer",
        description: "Ein Mord im Schnee.",
        coverId: 12345,
      },
      filled: ["title", "description", "pages", "publishedYear", "publisher", "coverId"],
      kept: [],
    });
  });

  it("never overwrites what the admin typed", () => {
    const result = fillFromLookup(
      { ...EMPTY_BOOK_FORM, title: "Mein Titel", pages: "300", coverId: 999 },
      lookup,
    );
    expect(result.patch).not.toHaveProperty("title");
    expect(result.patch).not.toHaveProperty("pages");
    expect(result.patch).not.toHaveProperty("coverId");
    expect(result.kept).toEqual(["title", "pages", "coverId"]);
  });

  it("reads as a sentence", () => {
    expect(listFields(["title", "publishedYear", "coverId"])).toBe("title, year and cover");
    expect(listFields(["pages"])).toBe("pages");
  });
});
