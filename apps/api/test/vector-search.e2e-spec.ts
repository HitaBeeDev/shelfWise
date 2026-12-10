import { setup } from "./vector-search.fixture.js";

describe("vector search (database) · distance and filters", () => {
  const fixture = setup();
  const { query, key, far, near } = fixture;

  it("returns every in-budget book even when 60 nearer ones are over budget", async () => {
    const hits = await fixture.search.search(query, { priceMaxCents: 1000, genre: key });
    expect(hits.map((h) => h.id)).toEqual(far); // nearest first, old-model row ignored
    expect(hits[0]!.distance).toBeLessThan(hits[2]!.distance);
  });

  it("ranks by distance without filters, and respects the limit", async () => {
    const hits = await fixture.search.search(query, { genre: key }, {}, 5);
    expect(hits.map((h) => h.id)).toEqual(near.slice(0, 5));
  });
});
