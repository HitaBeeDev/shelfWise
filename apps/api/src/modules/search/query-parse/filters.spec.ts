import { parseQuery } from "../parse-query.js";

const hard = (q: string) => parseQuery(q).hard;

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
