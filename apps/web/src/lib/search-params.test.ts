import { describe, expect, it } from "vitest";

import { parseSearchParams } from "./search-params";

describe("parseSearchParams", () => {
  it("trims the query and defaults to the first page", () => {
    expect(parseSearchParams({ q: "  dune " })).toEqual({ q: "dune", ignored: [], page: 1 });
  });

  it("takes the first of repeated values and a valid page", () => {
    expect(parseSearchParams({ q: ["a", "b"], page: "3" })).toMatchObject({ q: "a", page: 3 });
  });

  it("drops constraints it does not know", () => {
    expect(parseSearchParams({ ignore: "not-a-constraint, ," }).ignored).toEqual([]);
  });
});
