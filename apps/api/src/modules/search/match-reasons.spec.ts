import { matchReasons } from "./match-reasons.js";
import { parseQuery } from "./parse-query.js";
import type { RerankedResult } from "./rerank.js";

describe("matchReasons", () => {
  const result = (boosts: RerankedResult["boosts"]) =>
    ({ ranks: { vector: 1 }, boosts }) as unknown as RerankedResult;

  it("lists filters for every result, but a soft preference only where it applied", () => {
    const parse = parseQuery("a short cozy mystery under €15 in English");
    expect(matchReasons(result({}), parse, null)).toEqual(["under €15", "in english", "mystery"]);
    expect(matchReasons(result({ preferShort: 0.003 }), parse, null)).toContain("short read");
  });

  it("says which title or name matched", () => {
    const parse = parseQuery("diogenes");
    const by = (ranks: Record<string, number>) =>
      matchReasons({ ranks, boosts: {} } as unknown as RerankedResult, parse, null)[0];
    expect(by({ title: 1, originalTitle: 2 })).toBe("title match");
    expect(by({ originalTitle: 1 })).toBe("original title match");
    expect(by({ translatedTitle: 1 })).toBe("translated title match");
    expect(by({ publisher: 1, fullText: 3 })).toBe("publisher match");
  });

  it("names the series and the book's number in it", () => {
    const parse = parseQuery("hunger games");
    const result = { ranks: { series: 2, vector: 4 }, boosts: {} } as unknown as RerankedResult;
    const series = { name: "The Hunger Games", position: 2 };
    expect(matchReasons(result, parse, null, series)[0]).toBe("book 2 of The Hunger Games");
    // a title match says more
    const byTitle = { ...result, ranks: { title: 1, series: 1 } } as RerankedResult;
    expect(matchReasons(byTitle, parse, null, series)[0]).toBe("title match");
  });
});
