import { parseQuery } from "../parse-query.js";
import { ENGLISH } from "./english-phrasings.fixture.js";
import { GERMAN } from "./german-phrasings.fixture.js";
import { DEMO_QUERIES } from "./phrasings.fixture.js";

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
