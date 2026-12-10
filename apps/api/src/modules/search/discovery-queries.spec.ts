import { discoveryQueries } from "./discovery-queries.js";
import { parseQuery } from "./parse-query.js";

describe("discoveryQueries", () => {
  it("looks up an author with the search's language and years", () => {
    const queries = discoveryQueries(parseQuery("von Sebastian Fitzek auf Deutsch nach 2020"));
    expect(queries[0]?.author).toMatch(/fitzek/i);
    expect(queries[0]?.language).toBe("de");
    expect(queries[0]?.firstPublishedFrom).toBeGreaterThanOrEqual(2020);
  });

  it("finds the book a 'like X' search compares with", () => {
    const [lookup] = discoveryQueries(parseQuery("something like The Hobbit"));
    expect(lookup?.title).toMatch(/hobbit/i);
    expect(lookup?.limit).toBe(3);
  });

  it("searches the shopper's words without filler, and the genre's shelf", () => {
    const queries = discoveryQueries(parseQuery("a cozy mystery set in winter under €15"));
    expect(queries[0]?.text).toMatch(/cozy/);
    expect(queries[0]?.text).not.toMatch(/\b(?:a|in|set|under)\b/);
    expect(queries.some((q) => q.genre === "mystery")).toBe(true);
    expect(queries.length).toBeLessThanOrEqual(2);
  });

  it("asks nothing for an empty query", () => {
    expect(discoveryQueries(parseQuery(""))).toEqual([]);
  });
});
