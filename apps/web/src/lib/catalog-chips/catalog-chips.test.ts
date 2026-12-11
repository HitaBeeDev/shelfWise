import type { CatalogFacets } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { catalogFilterChips } from "./catalog-filter-chips";

const facets: CatalogFacets = {
  authors: [{ slug: "eoin-colfer", name: "Eoin Colfer", count: 1 }],
  publishers: [{ name: "Carlsen", count: 11 }],
};
/** Prices keep a non-breaking space before "€" (no wrap inside a chip). */
const labels = (params: Record<string, string>) =>
  catalogFilterChips(params, facets).map((c) => c.label.replaceAll("\u00a0", " "));

describe("catalogFilterChips", () => {
  it("★ names every active filter in the sidebar's order (CHECKLIST 25.4)", () => {
    expect(
      labels({
        edition: "special",
        age: "6-8",
        publisher: "carlsen",
        rating: "4",
        after: "2020",
        pagesMax: "199",
        priceMin: "10",
        priceMax: "15,5",
        language: "de",
        format: "HARDCOVER",
        author: "eoin-colfer",
        award: "won",
        inStock: "false",
        sort: "newest",
        page: "3",
      }),
    ).toEqual([
      "Incl. unavailable",
      "Award winners",
      "Eoin Colfer",
      "Hardcover",
      "Deutsch",
      "10 € – 15,50 €",
      "Under 200 pages",
      "Since 2020",
      "4★ and up",
      "Carlsen",
      "Age 6–8 years",
      "Special editions",
    ]);
  });

  it("makes one chip per range, removing both ends", () => {
    expect(labels({ priceMax: "15" })).toEqual(["Up to 15 €"]);
    expect(catalogFilterChips({ priceMax: "15" }, facets)[0]?.remove).toEqual({
      priceMin: undefined,
      priceMax: undefined,
    });
    expect(labels({ pagesMin: "401" })).toEqual(["Over 400 pages"]);
    expect(labels({ pagesMin: "200", pagesMax: "400" })).toEqual(["200–400 pages"]);
    expect(labels({ age: "0-5" })).toEqual(["Age up to 5 years"]);
  });

  it("falls back to the URL's value for unknown names and skips values the catalog ignores", () => {
    expect(labels({ author: "someone-else", publisher: "Kein Verlag" })).toEqual([
      "someone-else",
      "Kein Verlag",
    ]);
    expect(labels({ format: "EBOOK", age: "99", rating: "9", sort: "price_asc" })).toEqual([]);
  });
});
