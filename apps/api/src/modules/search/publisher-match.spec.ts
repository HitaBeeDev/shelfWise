import { publisherDistance, publisherWords } from "./publisher-match.js";

describe("publisherDistance", () => {
  it.each([
    ["Diogenes", "Diogenes", 0],
    ["diogenes", "Diogenes Verlag", 0],
    ["dtv", "dtv Verlagsgesellschaft", 0],
    ["penguin", "Penguin Books", 0],
    ["fischer", "FISCHER Taschenbuch", 0],
    ["Kiepenheuer & Witsch", "Kiepenheuer & Witsch", 0],
    ["kiepenheuer", "Kiepenheuer & Witsch", 0],
    ["lubbe", "Lübbe", 0],
    ["Diogens", "Diogenes", 1],
    ["Bloomsbery", "Bloomsbury", 1],
    ["random house", "Random House", 0],
  ])("%s names %s (%i edits)", (query, publisher, edits) => {
    expect(publisherDistance(query, publisher)).toBe(edits);
  });

  it.each([
    // a later word alone doesn't name the publisher
    ["house", "Random House"],
    ["heyne", "Wilhelm Heyne Verlag"],
    // short words must be exact; longer ones get one typo per 5–7 letters
    ["dtb", "dtv"],
    ["Diognse", "Diogenes Verlag"],
    // every query word must be in the name
    ["krimi diogenes", "Diogenes"],
    // only filler
    ["verlag", "Goldmann Verlag"],
    ["", "Diogenes"],
  ])("%s does not name %s", (query, publisher) => {
    expect(publisherDistance(query, publisher)).toBeNull();
  });

  it("drops filler words and folds accents", () => {
    expect(publisherWords("Bastei Lübbe Taschenbuch Verlag")).toEqual(["bastei", "lubbe"]);
  });
});
