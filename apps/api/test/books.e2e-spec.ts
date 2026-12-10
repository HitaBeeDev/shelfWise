import { setupBooks } from "./books.fixture.js";

describe("catalog listing and boundaries", () => {
  const fixture = setupBooks();
  const { key, ids, list } = fixture;

  it("hides inactive and unavailable editions by default and returns custom covers", async () => {
    const result = await list();
    expect(result.items.map((p) => p.id)).toEqual([ids[1], ids[0]]);
    expect(result.items[1]?.coverUrl).toBe("https://example.com/cover.jpg");
    expect(result.items[0]?.coverUrl).toBeNull();
    expect(result.pageInfo.totalItems).toBe(2);
    expect((await list({ inStock: "false" })).pageInfo.totalItems).toBe(3);
  });

  it.each([
    ["genre", key, [0, 1]],
    ["genre", `${key}-child`, [1]],
    ["genre", "missing-genre", []],
    ["author", "missing-author", []],
    ["priceMinCents", 1100, [1]],
    ["priceMaxCents", 1000, [0]],
    ["format", "PAPERBACK", [0]],
    ["language", "de", [1]],
    ["pagesMin", 200, [1]],
    ["pagesMax", 100, [0]],
    ["publishedAfter", 2001, [1]],
    ["publishedBefore", 2000, [0]],
    ["tag", "winter", [0]],
    ["ratingMin", 4.5, [0]],
    ["publisher", "test", [0]],
    ["publisher", `ümlaut ${key}`, [1]],
    ["publisher", "Tes", []],
    ["age", "6-8", [0]],
    ["age", "9-11", []],
    ["edition", "signed", [0]],
    ["edition", "special", [1]],
  ])("filters %s=%s", async (field, value, expected) => {
    const result = await list({ [field]: value });
    expect(result.items.map((p) => p.id).sort()).toEqual(expected.map((i) => ids[i]).sort());
  });

  it("combines filters with inclusive boundaries", async () => {
    const result = await list({
      genre: key,
      priceMinCents: 1000,
      priceMaxCents: 1000,
      pagesMin: 100,
      pagesMax: 100,
      publishedAfter: 2000,
      publishedBefore: 2000,
      format: "PAPERBACK",
      language: "en",
      tag: "winter",
      ratingMin: 4.5,
    });
    expect(result.items.map((p) => p.id)).toEqual([ids[0]]);
    expect((await list({ priceMinCents: 1200, priceMaxCents: 1000 })).items).toEqual([]);
  });
});
