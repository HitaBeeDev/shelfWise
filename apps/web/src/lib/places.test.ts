import { cityFits, normalizeCity } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { placeHint } from "./places";

const berlin = { known: true, cities: ["Berlin"] };
const lausitz = { known: true, cities: ["Frauendorf", "Grünewald", "Ruhland"] };

describe("postal code ↔ city hints (CHECKLIST 25.7)", () => {
  it("fills one town, offers several, says nothing when it fits", () => {
    expect(placeHint({ country: "DE", postalCode: "10115", city: "", places: berlin })).toEqual({
      kind: "fill",
      city: "Berlin",
    });
    expect(placeHint({ country: "DE", postalCode: "01945", city: " ", places: lausitz })).toEqual({
      kind: "choose",
      cities: lausitz.cities,
    });
    expect(
      placeHint({ country: "DE", postalCode: "10115", city: "berlin-mitte", places: berlin }),
    ).toEqual({ kind: "none" });
    expect(
      placeHint({ country: "DE", postalCode: "01945", city: "Gruenewald", places: lausitz }),
    ).toEqual({ kind: "none" });
  });

  it("flags a city that doesn't belong to the code, and an unknown code", () => {
    expect(
      placeHint({ country: "DE", postalCode: "10115", city: "München", places: berlin }),
    ).toEqual({ kind: "mismatch", cities: ["Berlin"] });
    expect(
      placeHint({
        country: "DE",
        postalCode: "99999",
        city: "",
        places: { known: true, cities: [] },
      }),
    ).toEqual({ kind: "unknown" });
  });

  it("format: only once it can't become right; no answer means no hint", () => {
    expect(placeHint({ country: "DE", postalCode: "101", city: "", places: undefined })).toEqual({
      kind: "none",
    });
    expect(placeHint({ country: "AT", postalCode: "10115", city: "", places: undefined })).toEqual({
      kind: "format",
      digits: 4,
    });
    expect(placeHint({ country: "CH", postalCode: "80a1", city: "", places: undefined })).toEqual({
      kind: "format",
      digits: 4,
    });
    expect(
      placeHint({
        country: "DE",
        postalCode: "10115",
        city: "X",
        places: { known: false, cities: [] },
      }),
    ).toEqual({ kind: "none" });
  });
});

describe("city names", () => {
  it("compare without case, accents and German spelling variants", () => {
    expect(normalizeCity("München")).toBe(normalizeCity("Muenchen"));
    expect(normalizeCity("Zürich")).toBe(normalizeCity("zurich"));
    expect(cityFits("Frankfurt", ["Frankfurt am Main"])).toBe(true);
    expect(cityFits("Wien", ["Wien"])).toBe(true);
    expect(cityFits("Hamburg", ["Berlin"])).toBe(false);
    expect(cityFits("Berlinchen", ["Berlin"])).toBe(false);
  });
});
