import { type FilterableBook, hardFilterSql, hardViolations } from "./hard-filters.js";
import { parseQuery } from "./parse-query.js";

const book: FilterableBook = {
  isActive: true,
  stock: 3,
  priceCents: 1500,
  pages: 200,
  language: "de",
  publishedYear: 2016,
  format: "PAPERBACK",
  workId: "w1",
  genreSlugs: ["cozy-crime", "mystery"],
  authorIds: ["a1"],
};
const hardOf = (q: string) => parseQuery(q).hard;

describe("hardViolations: the checklist's examples", () => {
  it("never lets a €16 book through 'under €15'", () => {
    expect(hardViolations({ ...book, priceCents: 1600 }, hardOf("under €15"))).toEqual(["price"]);
    expect(hardViolations({ ...book, priceCents: 1501 }, hardOf("under €15"))).toEqual(["price"]);
    // "under" is strict: exactly €15 is not under €15 ("up to €15" would allow it).
    expect(hardViolations({ ...book, priceCents: 1500 }, hardOf("under €15"))).toEqual(["price"]);
    expect(hardViolations({ ...book, priceCents: 1499 }, hardOf("under €15"))).toEqual([]);
    expect(hardViolations({ ...book, priceCents: 1500 }, hardOf("up to €15"))).toEqual([]);
  });

  it("never lets a 250-page book through 'under 200 pages'", () => {
    expect(hardViolations({ ...book, pages: 250 }, hardOf("under 200 pages"))).toEqual(["pages"]);
    expect(hardViolations({ ...book, pages: 201 }, hardOf("unter 200 Seiten"))).toEqual(["pages"]);
    expect(hardViolations({ ...book, pages: 200 }, hardOf("under 200 pages"))).toEqual([]);
  });

  it("never lets an English book through 'auf Deutsch'", () => {
    expect(hardViolations({ ...book, language: "en" }, hardOf("auf Deutsch"))).toEqual([
      "language",
    ]);
    expect(hardViolations(book, hardOf("auf Deutsch"))).toEqual([]);
  });
});

describe("hardViolations: every constraint", () => {
  it("always requires active, in-stock books, even with no constraints", () => {
    expect(hardViolations({ ...book, isActive: false, stock: 0 }, {})).toEqual([
      "inactive",
      "out-of-stock",
    ]);
  });

  it.each([
    ["ab 16 Euro", "price"],
    ["zwischen 10 und 14 Euro", "price"],
    ["in English", "language"],
    ["published before 2016", "year"],
    ["from the 90s", "year"],
    ["hardcover", "format"],
    ["fantasy", "genre"],
  ] as const)("%s → %s", (q, violation) => {
    expect(hardViolations(book, hardOf(q))).toEqual([violation]);
  });

  it("matches a parent genre through the book's own genre", () => {
    expect(hardViolations(book, { genre: "mystery" })).toEqual([]);
  });

  it("checks the resolved author and the 'like X' work", () => {
    expect(hardViolations(book, {}, { authorId: "a2" })).toEqual(["author"]);
    expect(hardViolations(book, {}, { authorId: "a1" })).toEqual([]);
    expect(hardViolations(book, {}, { excludeWorkIds: ["w1"] })).toEqual(["like-work"]);
  });

  it("reports every broken constraint at once", () => {
    const cheapShortGerman = hardOf("unter 10 Euro, unter 100 Seiten, auf Englisch");
    expect(hardViolations(book, cheapShortGerman)).toEqual(["price", "pages", "language"]);
  });
});

describe("hardFilterSql", () => {
  it("binds every value as a parameter, never into the SQL text", () => {
    const sql = hardFilterSql(
      hardOf("mystery under €15, unter 200 Seiten, auf Deutsch, paperback, since 2015"),
      { authorId: "a-uuid", excludeWorkIds: ["w-uuid"] },
    );
    expect(sql.values).toEqual([
      1499,
      200,
      "de",
      2015,
      "PAPERBACK",
      "mystery",
      "mystery",
      "a-uuid",
      "w-uuid",
    ]);
    expect(sql.text).not.toMatch(/1499|200|'de'|PAPERBACK|mystery/);
    expect(sql.text).toContain("p.price_cents <= $1");
    expect(sql.text).toContain("p.pages <= $2");
  });

  it("is only 'active and in stock' without constraints", () => {
    const sql = hardFilterSql({});
    expect(sql.text).toBe("p.is_active AND p.stock > 0");
    expect(sql.values).toEqual([]);
  });
});
