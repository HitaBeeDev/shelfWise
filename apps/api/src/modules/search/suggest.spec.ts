import { authorTier, escapeLike, TYPO_TIER } from "./suggest.service.js";

describe("authorTier", () => {
  it("ranks the start of the name, then a later word, then a misspelt name", () => {
    expect(authorTier("agat", "Agatha Christie")).toBe(0);
    expect(authorTier("tolk", "J.R.R. Tolkien")).toBe(1);
    expect(authorTier("ruiz zaf", "Carlos Ruiz Zafón")).toBe(1);
    expect(authorTier("Tolkein", "J.R.R. Tolkien")).toBe(TYPO_TIER + 1);
  });

  it("ignores case and accents", () => {
    expect(authorTier("SUSKIND", "Patrick Süskind")).toBe(1);
    expect(authorTier("zafon", "Carlos Ruiz Zafón")).toBe(1);
  });

  it("never matches text in the middle of a word, or an unrelated name", () => {
    expect(authorTier("der", "Laura Ingalls Wilder")).toBeNull();
    expect(authorTier("murak", "Holly Jackson")).toBeNull();
  });
});

describe("escapeLike", () => {
  it("makes LIKE wildcards literal", () => {
    expect(escapeLike("100%_a\\b")).toBe("100\\%\\_a\\\\b");
    expect(escapeLike("Hobbit")).toBe("Hobbit");
  });
});
