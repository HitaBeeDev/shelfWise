import { correctQuery, correctWord, type Vocabulary } from "./spelling.js";

const vocab = (entries: Record<string, number>): Vocabulary =>
  new Map(
    Object.entries(entries).map(([word, freq]) => [
      word.normalize("NFKD").replace(/\p{M}/gu, ""),
      { word, freq },
    ]),
  );

describe("spelling", () => {
  const catalog = vocab({
    dystopian: 10,
    novel: 150,
    sapiens: 5,
    sapphire: 2,
    zafón: 1,
    winter: 20,
    winters: 1,
    mystery: 10,
  });

  it("swaps a misspelt word for the nearest catalog word", () => {
    expect(correctWord("dystopain", catalog)).toBe("dystopian"); // swapped letters
    expect(correctWord("sapins", catalog)).toBe("sapiens"); // a missing letter
    expect(correctWord("Mystrey", catalog)).toBe("mystery");
  });

  it("prefers fewer edits, then the more used word", () => {
    expect(correctWord("wintr", catalog)).toBe("winter");
    expect(correctWord("wintes", vocab({ winter: 20, winters: 1 }))).toBe("winter");
    expect(correctWord("wintes", vocab({ winter: 20, wines: 50 }))).toBe("wines");
  });

  it("leaves known, short and hopeless words alone", () => {
    expect(correctWord("novel", catalog)).toBeNull();
    expect(correctWord("zafon", catalog)).toBeNull(); // known without the accent
    expect(correctWord("novl", catalog)).toBeNull(); // 4 letters: too short to guess
    expect(correctWord("blorft", catalog)).toBeNull();
    expect(correctWord("sapinz", catalog)).toBeNull(); // 2 edits in 6 letters
  });

  it("corrects only the free text and keeps the rest as typed", () => {
    expect(correctQuery("Dystopain novel unter 15 Euro", "Dystopain novel", catalog)).toBe(
      "Dystopian novel unter 15 Euro",
    );
    // "Wintes" is a filter word here (not in the free text): untouched.
    expect(correctQuery("sapins Wintes", "sapins", catalog)).toBe("sapiens Wintes");
    expect(correctQuery("cozy mystery", "cozy mystery", catalog)).toBeNull();
  });
});
