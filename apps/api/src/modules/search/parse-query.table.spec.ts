import { type HardConstraints, parseQuery } from "./parse-query.js";

/*
 * CHECKLIST 12.2: the parser's phrasing table. Each row pins the whole result, so a
 * change that breaks one phrasing (or leaks a constraint into the embedded text) fails
 * here. English and German, the price spellings shoppers actually type, and the four
 * demo queries from the shop's home page.
 */

interface Expected {
  hard?: HardConstraints;
  short?: true;
  gift?: true;
  author?: string;
  like?: string;
  /** What gets embedded. */
  text: string;
}

/** Copied from apps/web/src/components/shop/ExamplePrompts.tsx (EXAMPLE_PROMPTS). */
const DEMO_QUERIES: [string, Expected][] = [
  [
    "a cozy mystery set in winter under €15",
    { hard: { priceMaxCents: 1500, genre: "mystery" }, text: "cozy set in winter" },
  ],
  ["a short book for a train ride", { short: true, text: "" }],
  ["something like The Hobbit but for adults", { like: "The Hobbit", text: "for adults" }],
  [
    "ein spannender Krimi unter 12 Euro",
    { hard: { priceMaxCents: 1200, genre: "mystery" }, text: "spannender" },
  ],
];

const ENGLISH: [string, Expected][] = [
  ["under €15", { hard: { priceMaxCents: 1500 }, text: "" }],
  ["fantasy under 15€", { hard: { priceMaxCents: 1500, genre: "fantasy" }, text: "" }],
  ["thrillers 15€", { hard: { priceMaxCents: 1500, genre: "thriller" }, text: "" }],
  ["romance under €15,00", { hard: { priceMaxCents: 1500, genre: "romance" }, text: "" }],
  ["below 15 euros", { hard: { priceMaxCents: 1500 }, text: "" }],
  ["less than 15", { hard: { priceMaxCents: 1500 }, text: "" }],
  ["max. 9.99 EUR", { hard: { priceMaxCents: 999 }, text: "" }],
  ["between 10 and 20", { hard: { priceMinCents: 1000, priceMaxCents: 2000 }, text: "" }],
  ["over €20 hardcover", { hard: { priceMinCents: 2000, format: "HARDCOVER" }, text: "" }],
  ["cheap sci-fi", { hard: { priceMaxCents: 1200, genre: "science-fiction" }, text: "" }],
  ["under 200 pages", { hard: { pagesMax: 200 }, text: "" }],
  ["a quick read about grief", { short: true, text: "about grief" }],
  ["by Murakmi", { author: "Murakmi", text: "" }],
  [
    "novels by Haruki Murakami in English",
    { hard: { language: "en" }, author: "Haruki Murakami", text: "" },
  ],
  ["German books about the sea", { hard: { language: "de" }, text: "about the sea" }],
  ["published after 2015", { hard: { publishedYearMin: 2016 }, text: "" }],
  [
    "sci-fi from the 90s",
    {
      hard: { publishedYearMin: 1990, publishedYearMax: 1999, genre: "science-fiction" },
      text: "",
    },
  ],
  ["a paperback whodunit", { hard: { format: "PAPERBACK", genre: "mystery" }, text: "" }],
  ["historical fiction set in Rome", { hard: { genre: "historical" }, text: "set in Rome" }],
  ["a gift for my dad who loves sailing", { gift: true, text: "for my dad who loves sailing" }],
  ["similar to Dune", { like: "Dune", text: "" }],
  ["books for kids under 10", { text: "for kids under 10" }],
  ["short stories by Alice Munro", { author: "Alice Munro", text: "short stories" }],
  ["a quiet novel about grief and gardens", { text: "quiet novel about grief and gardens" }],
];

const GERMAN: [string, Expected][] = [
  ["unter 12 Euro", { hard: { priceMaxCents: 1200 }, text: "" }],
  ["Fantasy unter 15€", { hard: { priceMaxCents: 1500, genre: "fantasy" }, text: "" }],
  [
    "ein kurzer Fantasyroman unter 300 Seiten",
    { hard: { pagesMax: 300, genre: "fantasy" }, short: true, text: "" },
  ],
  ["Fantasy-Bücher auf Deutsch", { hard: { language: "de", genre: "fantasy" }, text: "" }],
  ["ein Science-Fiction-Roman", { hard: { genre: "science-fiction" }, text: "" }],
  ["Krimis für 15 Euro", { hard: { priceMaxCents: 1500, genre: "mystery" }, text: "" }],
  ["bis 12€", { hard: { priceMaxCents: 1200 }, text: "" }],
  ["höchstens 15,50 €", { hard: { priceMaxCents: 1550 }, text: "" }],
  ["zwischen 10 und 20 Euro", { hard: { priceMinCents: 1000, priceMaxCents: 2000 }, text: "" }],
  ["ab 10 Euro", { hard: { priceMinCents: 1000 }, text: "" }],
  ["ein günstiger Liebesroman", { hard: { priceMaxCents: 1200, genre: "romance" }, text: "" }],
  ["unter 200 Seiten", { hard: { pagesMax: 200 }, text: "" }],
  ["etwas Kurzes für die Zugfahrt", { short: true, text: "" }],
  ["Krimis von Dürrenmatt", { hard: { genre: "mystery" }, author: "Dürrenmatt", text: "" }],
  ["auf Deutsch", { hard: { language: "de" }, text: "" }],
  ["Thriller auf Englisch", { hard: { language: "en", genre: "thriller" }, text: "" }],
  ["deutsche Bücher über Trauer", { hard: { language: "de" }, text: "über Trauer" }],
  ["nach 2015 erschienen", { hard: { publishedYearMin: 2016 }, text: "" }],
  ["seit 2015", { hard: { publishedYearMin: 2015 }, text: "" }],
  ["Romane aus den 90ern", { hard: { publishedYearMin: 1990, publishedYearMax: 1999 }, text: "" }],
  ["ein Taschenbuch", { hard: { format: "PAPERBACK" }, text: "" }],
  ["gebunden, als Geschenk", { hard: { format: "HARDCOVER" }, gift: true, text: "" }],
  ["ein Geschenk für meine Mutter", { gift: true, text: "für meine Mutter" }],
  ["wie Der Hobbit", { like: "Der Hobbit", text: "" }],
  [
    "Bücher wie Der Name der Rose auf Deutsch",
    { hard: { language: "de" }, like: "Der Name der Rose", text: "" },
  ],
  [
    "ich suche einen Krimi im Winter unter 200 Seiten bis 12 Euro",
    { hard: { pagesMax: 200, priceMaxCents: 1200, genre: "mystery" }, text: "im Winter" },
  ],
  ["wie man Brot backt", { text: "wie man Brot backt" }],
];

const ROWS = [...DEMO_QUERIES, ...ENGLISH, ...GERMAN];

describe("parseQuery phrasing table", () => {
  it("has at least 40 phrasings, in both languages, with the demo queries", () => {
    expect(ROWS.length).toBeGreaterThanOrEqual(40);
    expect(ENGLISH.length).toBeGreaterThanOrEqual(20);
    expect(GERMAN.length).toBeGreaterThanOrEqual(20);
    expect(DEMO_QUERIES).toHaveLength(4);
    const queries = ROWS.map(([q]) => q).join(" ");
    for (const spelling of ["15€", "€15,00", "15 Euro"]) expect(queries).toContain(spelling);
  });

  it.each(ROWS)("%s", (query, expected) => {
    const parse = parseQuery(query);
    expect({
      hard: parse.hard,
      short: parse.soft.preferShort,
      gift: parse.soft.preferHardcover,
      author: parse.authorText,
      like: parse.likeText,
      text: parse.semanticText,
    }).toEqual({
      hard: expected.hard ?? {},
      short: expected.short ?? false,
      gift: expected.gift ?? false,
      author: expected.author,
      like: expected.like,
      text: expected.text,
    });
  });
});
