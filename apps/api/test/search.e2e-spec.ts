import request from "supertest";

import { setup } from "./search.fixture.js";

describe("GET /search (database + model) · interpretation", () => {
  const fixture = setup();
  const { get, tag, ids, authorId, authorName } = fixture;

  it("applies every constraint, resolves a typo'd author and shows the chips", async () => {
    // No genre word: the fixtures live in a test-only genre, not in "mystery".
    const result = await get(
      `ein Mord im Winter unter 15 Euro auf Deutsch von Qelvin Marowby${tag}`,
    );
    expect(result.items.map((i) => i.id)).toEqual([ids.germanCheap]);
    expect(result.interpreted.author).toMatchObject({ id: authorId, name: authorName });
    expect(result.interpreted.chips.map((c) => c.constraint)).toEqual([
      "price",
      "language",
      "author",
    ]);
    expect(result.interpreted.parsed.hard).toMatchObject({ priceMaxCents: 1499, language: "de" });
  }, 60_000);

  it("removing the price chip brings the pricier book back", async () => {
    const result = await get(`Krimi auf Deutsch von ${authorName} unter 15 Euro`, {
      ignore: "price,genre",
    });
    expect(result.items.map((i) => i.id).sort()).toEqual(
      [ids.germanCheap, ids.germanPricey].sort(),
    );
  }, 60_000);

  it("'like X' resolves the book, leaves its work out and shows it in the interpretation", async () => {
    const result = await get(`books like Frostnacht ${tag} von ${authorName}`);
    expect(result.interpreted.likeBook).toMatchObject({ id: ids.germanCheap });
    expect(result.interpreted.chips[0]).toEqual({
      constraint: "like",
      label: `Like: Frostnacht ${tag}`,
    });
    expect(result.items.map((i) => i.id)).not.toContain(ids.germanCheap);
    expect(result.items.length).toBeGreaterThan(0);
  }, 60_000);

  it("rejects an empty query", async () => {
    await request(fixture.app.getHttpServer()).get("/api/v1/search").query({ q: "" }).expect(400);
  });
});
