import { CHEAP_MAX_CENTS, parseQuery, withoutIgnored } from "./parse-query.js";

const hard = (q: string) => parseQuery(q).hard;

describe("parseQuery: price", () => {
  it.each([
    ["under €15", 1499],
    ["under 15€", 1499],
    ["below 15 euros", 1499],
    ["less than 15", 1499],
    ["books up to 12,99 €", 1299],
    ["unter 12 Euro", 1199],
    ["bis 12€", 1200],
    ["höchstens 9.50 EUR", 950],
  ])("%s → max %i cents", (q, cents) => {
    expect(hard(q).priceMaxCents).toBe(cents);
  });

  it.each([
    ["between 10 and 20 euros", 1000, 2000],
    ["between €10 and €20", 1000, 2000],
    ["between 10 and 20", 1000, 2000],
    ["zwischen 10 und 20 Euro", 1000, 2000],
    ["von 20 bis 10 €", 1000, 2000],
    ["€10–20", 1000, 2000],
  ])("%s → %i–%i cents", (q, min, max) => {
    expect(hard(q)).toMatchObject({ priceMinCents: min, priceMaxCents: max });
  });

  it.each([
    ["over €20", 2000],
    ["mindestens 15 Euro", 1500],
    ["ab 10€", 1000],
  ])("%s → min %i cents", (q, cents) => {
    expect(hard(q).priceMinCents).toBe(cents);
    expect(hard(q).priceMaxCents).toBeUndefined();
  });

  it.each(["cheap thriller", "ein günstiger Krimi", "something affordable"])(
    "%s → the cheap ceiling",
    (q) => {
      expect(hard(q).priceMaxCents).toBe(CHEAP_MAX_CENTS);
    },
  );

  it("keeps an explicit price over 'cheap'", () => {
    expect(hard("cheap, under €8").priceMaxCents).toBe(799);
  });

  it.each([
    "under 2000 words",
    "books for kids under 10",
    "für Kinder unter 12 Jahren",
    "under 12 years",
  ])("doesn't read an age or a big bare number as a price: %s", (q) => {
    expect(hard(q).priceMaxCents).toBeUndefined();
    expect(parseQuery(q).semanticText).toMatch(/\d/); // the words stay, in order
  });
});

describe("parseQuery: length", () => {
  it.each([
    ["under 200 pages", 200],
    ["unter 200 Seiten", 200],
    ["fewer than 150 pages", 150],
    ["max 300 Seiten", 300],
  ])("%s → pagesMax %i, never a price", (q, pages) => {
    expect(hard(q)).toEqual({ pagesMax: pages });
  });

  it.each([
    "something short",
    "a quick read",
    "for a train ride",
    "etwas Kurzes",
    "für die Zugfahrt",
  ])("%s → prefers short books (soft, not a filter)", (q) => {
    const parse = parseQuery(q);
    expect(parse.soft.preferShort).toBe(true);
    expect(parse.hard.pagesMax).toBeUndefined();
  });
});

describe("parseQuery: author", () => {
  it.each([
    ["by Murakami", "Murakami"],
    ["von Murakami", "Murakami"],
    ["something by Murakmi under €15", "Murakmi"],
    ["novels by Haruki Murakami in English", "Haruki Murakami"],
    ["Krimis von Friedrich Dürrenmatt", "Friedrich Dürrenmatt"],
  ])("%s → %s, as typed", (q, author) => {
    expect(parseQuery(q).authorText).toBe(author);
  });

  it.each(["a novel by the sea", "ein Roman von heute über Liebe"])(
    "doesn't read %s as an author",
    (q) => {
      expect(parseQuery(q).authorText).toBeUndefined();
    },
  );
});

describe("parseQuery: language, year, format, genre", () => {
  it.each([
    ["in German", "de"],
    ["auf Deutsch", "de"],
    ["German books about grief", "de"],
    ["deutsche Bücher", "de"],
    ["in English", "en"],
    ["auf Englisch", "en"],
    ["english novels", "en"],
  ])("%s → language %s", (q, language) => {
    expect(hard(q).language).toBe(language);
  });

  it("leaves 'German history' as a topic, not a language", () => {
    expect(hard("German history").language).toBeUndefined();
  });

  it.each([
    ["published after 2015", { publishedYearMin: 2016 }],
    ["since 2015", { publishedYearMin: 2015 }],
    ["nach 2015", { publishedYearMin: 2016 }],
    ["seit 2015", { publishedYearMin: 2015 }],
    ["before 2000", { publishedYearMax: 1999 }],
    ["from the 90s", { publishedYearMin: 1990, publishedYearMax: 1999 }],
    ["the 1980s", { publishedYearMin: 1980, publishedYearMax: 1989 }],
    ["aus den 90ern", { publishedYearMin: 1990, publishedYearMax: 1999 }],
    ["2010s", { publishedYearMin: 2010, publishedYearMax: 2019 }],
    ["zwischen 2000 und 2010", { publishedYearMin: 2000, publishedYearMax: 2010 }],
  ])("%s → %j", (q, years) => {
    expect(hard(q)).toEqual(years);
  });

  it.each([
    ["paperback", "PAPERBACK"],
    ["Taschenbuch", "PAPERBACK"],
    ["hardcover", "HARDCOVER"],
    ["gebunden", "HARDCOVER"],
    ["gebundene Ausgabe", "HARDCOVER"],
  ])("%s → %s", (q, format) => {
    expect(hard(q).format).toBe(format);
  });

  it.each([
    ["cozy mystery", "mystery"],
    ["ein Krimi", "mystery"],
    ["fantasy", "fantasy"],
    ["sci-fi", "science-fiction"],
    ["science fiction", "science-fiction"],
    ["romance", "romance"],
    ["Liebesroman", "romance"],
    ["thriller", "thriller"],
    ["historical fiction", "historical"],
    ["a memoir", "biography"],
  ])("%s → genre %s", (q, genre) => {
    expect(hard(q).genre).toBe(genre);
  });
});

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

describe("parseQuery: like X", () => {
  it.each([
    ["like The Hobbit", "The Hobbit", ""],
    ["books like The Hobbit but for adults", "The Hobbit", "for adults"],
    ["similar to Dune", "Dune", ""],
    ["wie Der Hobbit", "Der Hobbit", ""],
    ["Bücher wie Der Name der Rose auf Deutsch", "Der Name der Rose", ""],
    ["something like Gone Girl in German under €12", "Gone Girl", ""],
    ["like the hobbit by Tolkien", "the hobbit", ""],
    ["ähnlich wie Momo, aber kürzer", "Momo", ""],
    ["like It", "It", ""], // Stephen King: capitalised, a title
    ["wie Es", "Es", ""],
  ])("%s → like %j, leaving %j", (q, title, rest) => {
    const parse = parseQuery(q);
    expect(parse.likeText).toBe(title);
    expect(parse.semanticText).toBe(rest);
  });

  it("keeps the other constraints around the title", () => {
    expect(parseQuery("something like Gone Girl in German under €12").hard).toEqual({
      priceMaxCents: 1199,
      language: "de",
    });
    expect(parseQuery("like the hobbit by Tolkien").authorText).toBe("Tolkien");
  });

  it.each([
    "I'd like a short book about the sea",
    "wie man Brot backt",
    "books like these",
    "a story I would like to read",
    "something like it but shorter",
    "a book like that one",
  ])("doesn't read %j as a title", (q) => {
    expect(parseQuery(q).likeText).toBeUndefined();
  });
});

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
