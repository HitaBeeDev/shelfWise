import { parseQuery } from "../parse-query.js";
import { CHEAP_MAX_CENTS } from "./price.js";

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
