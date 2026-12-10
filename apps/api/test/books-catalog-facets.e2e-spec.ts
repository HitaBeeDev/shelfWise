import { catalogFacetsResponseSchema } from "@shelfwise/shared";
import request from "supertest";

import { setupBooks } from "./books.fixture.js";

describe("catalog ordering and facets", () => {
  const fixture = setupBooks();
  const { key, ids, list } = fixture;

  it.each([
    ["relevance", [1, 2, 0]],
    ["price_asc", [0, 1, 2]],
    ["price_desc", [2, 1, 0]],
    ["newest", [2, 1, 0]],
    ["rating", [0, 1, 2]],
  ])("sorts %s with stable pagination", async (sort, expected) => {
    const actual: string[] = [];
    for (let page = 1; page <= 3; page++) {
      const result = await list({ sort, inStock: "false", page, limit: 1 });
      expect(result.pageInfo).toEqual({ page, limit: 1, totalItems: 3, totalPages: 3 });
      actual.push(...result.items.map((p) => p.id));
    }
    expect(actual).toEqual(expected.map((i) => ids[i]));
    expect((await list({ page: 999999, limit: 1 })).items).toEqual([]);
  });

  it.each([
    { page: 0 },
    { limit: 101 },
    { priceMinCents: -1 },
    { ratingMin: 6 },
    { inStock: "no" },
    { sort: "unknown" },
    { language: "fr" },
    { pagesMin: 1.5 },
    { age: "8-12" },
    { edition: "first" },
    { publisher: " " },
  ])("rejects invalid query %j", async (query) => {
    await request(fixture.app.getHttpServer()).get("/api/v1/books").query(query).expect(400);
  });

  it("★ lists the genre's publishers and authors with in-stock counts (CHECKLIST 25.4)", async () => {
    const facets = async (genre: string) => {
      const response = await request(fixture.app.getHttpServer())
        .get("/api/v1/books/facets")
        .query({ genre })
        .expect(200);
      return catalogFacetsResponseSchema.parse(response.body);
    };
    // The parent genre takes its child's books; sold-out and inactive editions don't count.
    expect(await facets(key)).toEqual({
      publishers: [
        { name: "Test", count: 1 },
        { name: `Ümlaut ${key}`, count: 1 },
      ],
      authors: [{ slug: key, name: "Test Author", count: 2 }],
    });
    expect(await facets(`${key}-child`)).toEqual({
      publishers: [{ name: `Ümlaut ${key}`, count: 1 }],
      authors: [{ slug: key, name: "Test Author", count: 1 }],
    });
    expect(await facets("missing-genre")).toEqual({ publishers: [], authors: [] });
  });
});
