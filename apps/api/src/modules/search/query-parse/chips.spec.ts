import { parseQuery } from "../parse-query.js";
import { withoutIgnored } from "./without-ignored.js";

describe("parseQuery: soft preferences are chips too", () => {
  it("shows what reorders the results, without filtering anything", () => {
    const short = parseQuery("a short cozy mystery under €15 in English");
    expect(short.soft.preferShort).toBe(true);
    expect(short.chips.map((c) => c.label)).toContain("Short reads first (under 250 pages)");
    const gift = parseQuery("ein günstiges Geschenk");
    expect(gift.soft.preferHardcover).toBe(true);
    expect(gift.chips.map((c) => c.label)).toEqual(["Under €12", "Gift: hardcovers first"]);
    expect(parseQuery("a quick read for a train ride").chips.map((c) => c.constraint)).toEqual([
      "short",
    ]);
  });

  it("no gift chip when hardcover is already a filter", () => {
    expect(parseQuery("fantasy hardcover as a gift").chips.map((c) => c.label)).toEqual([
      "Hardcover",
      "Fantasy",
    ]);
  });

  it("removing the chip turns the preference off", () => {
    const parse = parseQuery("a short fantasy book as a gift");
    const result = withoutIgnored(parse, ["short", "gift"]);
    expect(result.soft).toEqual({ preferShort: false, preferHardcover: false });
    expect(result.chips.map((c) => c.constraint)).toEqual(["genre"]);
  });
});

describe("withoutIgnored", () => {
  it("drops the removed constraints and their chips, but never re-embeds the phrase", () => {
    const parse = parseQuery("mystery by Christie under €15 in German, like Poirot");
    const result = withoutIgnored(parse, ["price", "author", "like"]);
    expect(parse.likeText).toBe("Poirot");
    expect(result.likeText).toBeUndefined();
    expect(result.hard).toEqual({ language: "de", genre: "mystery" });
    expect(result.authorText).toBeUndefined();
    expect(result.chips.map((c) => c.constraint)).toEqual(["language", "genre"]);
    expect(result.semanticText).toBe(parse.semanticText);
    expect(result.semanticText).not.toContain("15");
  });

  it("returns the parse unchanged when nothing is ignored", () => {
    const parse = parseQuery("fantasy");
    expect(withoutIgnored(parse, [])).toBe(parse);
  });
});
