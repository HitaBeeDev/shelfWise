import { bayesianRating, chooseEdition, preferredLanguage } from "./edition-choice.js";
import { edition } from "./ranking.fixture.js";

describe("bayesianRating", () => {
  it("pulls books with few ratings towards 3.5", () => {
    expect(bayesianRating({ ratingAvg: 5, ratingCount: 1 })).toBeCloseTo((3.5 * 5 + 5) / 6);
    expect(bayesianRating({ ratingAvg: 4.6, ratingCount: 80 })).toBeGreaterThan(
      bayesianRating({ ratingAvg: 5, ratingCount: 1 }),
    );
    expect(bayesianRating({ ratingAvg: 0, ratingCount: 0 })).toBe(3.5);
  });
});

describe("chooseEdition", () => {
  it("prefers in stock, then the reader's language, then the better rated", () => {
    const soldOutEn = edition("a", { stock: 0 });
    const de = edition("b", { language: "de" });
    const en = edition("c", { ratingAvg: 3 });
    expect(chooseEdition([soldOutEn, de, en], "en")).toBe(en);
    expect(chooseEdition([soldOutEn, de, en], "de")).toBe(de);
    expect(chooseEdition([soldOutEn], "en")).toBe(soldOutEn);
    expect(chooseEdition([de, edition("d", { language: "de", ratingAvg: 4.9 })], null)?.id).toBe(
      "d",
    );
    expect(chooseEdition([], "en")).toBeNull();
  });

  it("breaks full ties by id, so the answer is stable", () => {
    expect(chooseEdition([edition("z"), edition("y")], "en")?.id).toBe("y");
  });
});

describe("preferredLanguage", () => {
  it("is the most common language, the first seen on a tie, null for none", () => {
    expect(preferredLanguage(["de", "en", "de"])).toBe("de");
    expect(preferredLanguage(["en", "de"])).toBe("en");
    expect(preferredLanguage([])).toBeNull();
  });
});
