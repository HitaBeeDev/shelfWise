import { bookListQuerySchema } from "@shelfwise/shared";

import { liveQueryFor } from "./live-list.js";

const query = (input: Record<string, unknown>) => bookListQuerySchema.parse(input);

describe("liveQueryFor", () => {
  it("sends genre, language, years and page to Open Library", () => {
    expect(
      liveQueryFor(
        query({ genre: "fantasy", language: "de", publishedAfter: 2025, page: 3, limit: 24 }),
      ),
    ).toEqual({
      genre: "fantasy",
      language: "de",
      firstPublishedFrom: 2025,
      sort: "popular",
      page: 3,
      limit: 24,
    });
  });

  it("searches an author by the name behind the shop's slug", () => {
    expect(liveQueryFor(query({ author: "sally-rooney" }), "Sally Rooney")).toMatchObject({
      author: "Sally Rooney",
    });
    expect(liveQueryFor(query({ author: "nobody-we-know" }), null)).toBeNull();
  });

  it("keeps what only the shop knows on Postgres", () => {
    for (const input of [
      { priceMaxCents: 1000 },
      { format: "HARDCOVER" },
      { pagesMax: 200 },
      { ratingMin: 4 },
      { awardWinner: "true" },
      { age: "9-11" },
      { edition: "signed" },
      { tag: "dragons" },
      { inStock: "false" },
      { inStock: "true" },
      { sort: "bestselling" },
      { sort: "price_asc" },
      { sort: "rating" },
      { limit: 100 },
    ]) {
      expect(liveQueryFor(query(input))).toBeNull();
    }
  });
});
