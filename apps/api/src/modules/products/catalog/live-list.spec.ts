import { bookListQuerySchema } from "@shelfwise/shared";

import { DISCOVER_PER_SHELF, livePlanFor, MAX_LIVE_PAGES } from "./live-list.js";

const query = (input: Record<string, unknown>) => bookListQuerySchema.parse(input);
const NOW = new Date("2026-12-03T12:00:00Z");

describe("livePlanFor", () => {
  it("opens All books on the Discover mix, with language and format kept", () => {
    expect(livePlanFor(query({ language: "de", format: "HARDCOVER", page: 2 }), null, NOW)).toEqual(
      {
        kind: "mix",
        base: { language: "de", format: "HARDCOVER", sort: "popular" },
        page: 2,
        perShelf: DISCOVER_PER_SHELF,
      },
    );
  });

  it("sends a genre with language, years and page to Open Library", () => {
    expect(
      livePlanFor(
        query({ genre: "fantasy", language: "de", publishedAfter: 2025, page: 3, limit: 24 }),
        null,
        NOW,
      ),
    ).toEqual({
      kind: "single",
      query: {
        genre: "fantasy",
        language: "de",
        firstPublishedFrom: 2025,
        sort: "popular",
        page: 3,
        limit: 24,
      },
    });
  });

  it("turns each shelf into one real query", () => {
    const single = (shelf: string) => {
      const plan = livePlanFor(query({ shelf }), null, NOW);
      return plan?.kind === "single" ? plan.query : null;
    };
    expect(single("new")?.firstPublishedFrom).toBe(2025);
    expect(single("popular")?.genre).toBeUndefined();
    expect(single("modern-fiction")?.genre).toBe("literary");
    expect(single("non-fiction")?.genre).toBe("non-fiction");
    expect(single("classics")?.genre).toBe("classics");
    // A genre page has no shelves: the genre wins.
    const plan = livePlanFor(query({ genre: "fantasy", shelf: "classics" }), null, NOW);
    expect(plan?.kind === "single" && plan.query.genre).toBe("fantasy");
  });

  it("searches an author by the name behind the shop's slug", () => {
    const plan = livePlanFor(query({ author: "sally-rooney" }), "Sally Rooney", NOW);
    expect(plan?.kind === "single" && plan.query.author).toBe("Sally Rooney");
    expect(livePlanFor(query({ author: "nobody-we-know" }), null, NOW)).toBeNull();
  });

  it("keeps what only the shop knows, and deep pages, on Postgres", () => {
    for (const input of [
      { priceMaxCents: 1000 },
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
      { page: MAX_LIVE_PAGES + 1 },
    ]) {
      expect(livePlanFor(query(input), null, NOW)).toBeNull();
    }
  });
});
