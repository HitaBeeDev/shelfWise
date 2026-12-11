import { describe, expect, it } from "vitest";

import { hasActiveFilters } from "./has-active-filters";
import { toBookListQuery } from "./to-book-list-query";

describe("catalog URL params", () => {
  it("★ reads the author, publisher, age and edition filters (CHECKLIST 25.4)", () => {
    expect(
      toBookListQuery({
        author: "ursula-k-le-guin",
        publisher: "  Carlsen ",
        age: "9-11",
        edition: "signed",
      }),
    ).toMatchObject({
      author: "ursula-k-le-guin",
      publisher: "Carlsen",
      age: "9-11",
      edition: "signed",
    });
  });

  it("drops invalid values instead of failing the page", () => {
    expect(
      toBookListQuery({ author: "Not A Slug", publisher: " ", age: "8-12", edition: "first" }),
    ).toMatchObject({
      author: undefined,
      publisher: undefined,
      age: undefined,
      edition: undefined,
    });
  });

  it("counts the new filters as active, sort and page as not", () => {
    expect(hasActiveFilters({ sort: "newest", page: "2" })).toBe(false);
    for (const key of ["author", "publisher", "age", "edition"]) {
      expect(hasActiveFilters({ [key]: "x" })).toBe(true);
    }
  });
});
