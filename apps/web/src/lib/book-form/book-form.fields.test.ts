import { describe, expect, it } from "vitest";

import { valid } from "./book-form.fixtures";
import { bookFormSchema } from "./book-form-schema";
import { isbnField } from "./isbn-field";
import { parseEuros } from "./parse-euros";
import { parseTags } from "./parse-tags";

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
});
