import { hardFilterSql } from "./hard-filters.js";
import { parseQuery } from "./parse-query.js";

const hardOf = (q: string) => parseQuery(q).hard;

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
