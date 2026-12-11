import { describe, expect, it } from "vitest";

import { valid } from "./book-form.fixtures";
import { bookFormSchema } from "./book-form-schema";

describe("bookFormSchema", () => {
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
});

describe("bookFormSchema", () => {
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
