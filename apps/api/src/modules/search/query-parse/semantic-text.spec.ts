import { parseQuery } from "../parse-query.js";

describe("parseQuery: soft preferences and leftovers", () => {
  it("keeps a title that starts with 'Gift' in the semantic text", () => {
    const parse = parseQuery("Gift from the Sea");
    expect(parse.soft.preferHardcover).toBe(false);
    expect(parse.semanticText).toBe("Gift from the Sea");
  });

  it("reads 'short stories' as a kind of book, not a wish for a short one", () => {
    const parse = parseQuery("short stories by Alice Munro");
    expect(parse.soft.preferShort).toBe(false);
    expect(parse.authorText).toBe("Alice Munro");
    expect(parse.semanticText).toBe("short stories");
  });

  it.each(["a gift for my dad", "as a present", "ein Geschenk", "gift ideas"])(
    "%s → prefers hardcover",
    (q) => {
      const parse = parseQuery(q);
      expect(parse.soft.preferHardcover).toBe(true);
      expect(parse.hard.format).toBeUndefined();
    },
  );

  it("splits a full English query", () => {
    expect(parseQuery("a cozy mystery set in winter under €15 in German, paperback")).toEqual({
      hard: { priceMaxCents: 1499, language: "de", format: "PAPERBACK", genre: "mystery" },
      soft: { preferShort: false, preferHardcover: false },
      semanticText: "cozy set in winter",
      chips: [
        { constraint: "price", label: "Under €15" },
        { constraint: "language", label: "In German" },
        { constraint: "format", label: "Paperback" },
        { constraint: "genre", label: "Mystery" },
      ],
    });
  });

  it("splits a full German query", () => {
    const parse = parseQuery(
      "Ich suche einen spannenden Krimi von Nesbø unter 200 Seiten bis 12 Euro",
    );
    expect(parse.hard).toEqual({ pagesMax: 200, priceMaxCents: 1200, genre: "mystery" });
    expect(parse.authorText).toBe("Nesbø");
    expect(parse.semanticText).toBe("spannenden");
  });

  it("keeps the user's casing in the semantic text and drops filler", () => {
    expect(parseQuery("I'm looking for books about the Roman Empire").semanticText).toBe(
      "about the Roman Empire",
    );
  });

  it("returns the whole query when nothing is a constraint", () => {
    expect(parseQuery("a quiet book about grief and gardens")).toMatchObject({
      hard: {},
      soft: { preferShort: false, preferHardcover: false },
      semanticText: "quiet book about grief and gardens",
      chips: [],
    });
  });

  it("is pure: same input, same output", () => {
    const q = "cheap fantasy by Pratchett for a train ride";
    expect(parseQuery(q)).toEqual(parseQuery(q));
  });
});
